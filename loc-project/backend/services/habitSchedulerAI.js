const pool = require("../db");

const DEFAULT_SCHEDULE = {
  morning_time: "08:45",
  morning_enabled: true,
  noon_time: "12:45",
  noon_enabled: true,
  evening_time: "19:45",
  evening_enabled: true,
};

let tablesInitialized = false;

async function ensureReminderTables() {
  if (tablesInitialized) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_reminder_settings (
        user_id INT PRIMARY KEY,
        enabled TINYINT(1) DEFAULT 0,
        ai_auto_adjust TINYINT(1) DEFAULT 1,
        morning_time VARCHAR(5) DEFAULT '08:45',
        morning_enabled TINYINT(1) DEFAULT 1,
        noon_time VARCHAR(5) DEFAULT '12:45',
        noon_enabled TINYINT(1) DEFAULT 1,
        evening_time VARCHAR(5) DEFAULT '19:45',
        evening_enabled TINYINT(1) DEFAULT 1,
        last_ai_analyzed_at DATETIME DEFAULT NULL,
        tx_count_since_analysis INT DEFAULT 0,
        consecutive_ignored_days INT DEFAULT 0,
        last_recovery_date DATE DEFAULT NULL,
        first_used_date DATE DEFAULT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    try {
      await pool.query("ALTER TABLE user_reminder_settings ADD COLUMN first_used_date DATE DEFAULT NULL");
    } catch { /* Đã có cột */ }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tx_time_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        transaction_id INT NULL,
        category VARCHAR(50) NOT NULL,
        tx_date DATE NOT NULL,
        transaction_time VARCHAR(5) NOT NULL,
        logged_at DATETIME NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_logged (user_id, logged_at)
      ) ENGINE=InnoDB;
    `);

    tablesInitialized = true;
  } catch (err) {
    console.error("Lỗi khởi tạo bảng smart reminder:", err.message);
  }
}

function getVNDateStr(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
}

function getVNTimeStr(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === "hour")?.value || "12";
  const minute = parts.find((p) => p.type === "minute")?.value || "00";
  return `${hour}:${minute}`;
}

function toMinutes(hhmm) {
  if (!/^\d{2}:\d{2}$/.test(String(hhmm || ""))) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function fromMinutes(totalMins) {
  const clamped = Math.max(7 * 60, Math.min(22 * 60 + 29, Math.round(totalMins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Chuẩn hóa khung giờ nhắc: luôn nằm ngoài giờ yên lặng (22:30 - 07:00).
 */
function sanitizeReminderTime(hhmm, fallback) {
  const mins = toMinutes(hhmm);
  if (mins === null) return fallback;
  if (mins < 7 * 60 || mins >= 22 * 60 + 30) {
    return fallback;
  }
  return fromMinutes(mins);
}

async function getOrCreateSettings(userId) {
  await ensureReminderTables();
  const [rows] = await pool.query(
    "SELECT * FROM user_reminder_settings WHERE user_id = ?",
    [userId]
  );

  if (rows.length === 0) {
    const todayVN = getVNDateStr(0);
    await pool.query(
      "INSERT IGNORE INTO user_reminder_settings (user_id, first_used_date) VALUES (?, ?)",
      [userId, todayVN]
    );
    return {
      user_id: userId,
      enabled: false,
      ai_auto_adjust: true,
      ...DEFAULT_SCHEDULE,
      last_ai_analyzed_at: null,
      tx_count_since_analysis: 0,
      consecutive_ignored_days: 0,
      last_recovery_date: null,
      first_used_date: todayVN,
    };
  }

  const r = rows[0];
  let firstUsedDate = r.first_used_date
    ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(r.first_used_date))
    : null;
  if (!firstUsedDate) {
    firstUsedDate = getVNDateStr(0);
    await pool.query(
      "UPDATE user_reminder_settings SET first_used_date = ? WHERE user_id = ? AND first_used_date IS NULL",
      [firstUsedDate, userId]
    ).catch(() => {});
  }

  return {
    user_id: userId,
    enabled: Boolean(r.enabled),
    ai_auto_adjust: Boolean(r.ai_auto_adjust),
    morning_time: r.morning_time || DEFAULT_SCHEDULE.morning_time,
    morning_enabled: r.morning_enabled !== 0,
    noon_time: r.noon_time || DEFAULT_SCHEDULE.noon_time,
    noon_enabled: r.noon_enabled !== 0,
    evening_time: r.evening_time || DEFAULT_SCHEDULE.evening_time,
    evening_enabled: r.evening_enabled !== 0,
    last_ai_analyzed_at: r.last_ai_analyzed_at,
    tx_count_since_analysis: Number(r.tx_count_since_analysis) || 0,
    consecutive_ignored_days: Number(r.consecutive_ignored_days) || 0,
    last_recovery_date: r.last_recovery_date
      ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(r.last_recovery_date))
      : null,
    first_used_date: firstUsedDate,
  };
}

/**
 * Âm thầm lưu log thời điểm ghi chép giao dịch (đặc biệt danh mục Ăn uống)
 * và tự động kích hoạt HabitSchedulerAI sau mỗi 7 ngày hoặc 15 giao dịch.
 */
async function logTransactionTime(userId, { transactionId = null, category = "other", txDate = null } = {}) {
  try {
    await ensureReminderTables();
    const vnTime = getVNTimeStr(new Date());
    const vnDate = txDate || getVNDateStr(0);

    await pool.query(
      `INSERT INTO tx_time_logs (user_id, transaction_id, category, tx_date, transaction_time, logged_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [userId, transactionId, String(category || "other"), vnDate, vnTime]
    );

    await pool.query(
      `INSERT INTO user_reminder_settings (user_id, tx_count_since_analysis, consecutive_ignored_days)
       VALUES (?, 1, 0)
       ON DUPLICATE KEY UPDATE
         tx_count_since_analysis = tx_count_since_analysis + 1,
         consecutive_ignored_days = 0`,
      [userId]
    );

    const settings = await getOrCreateSettings(userId);
    if (!settings.ai_auto_adjust) return;

    const daysSinceLast = settings.last_ai_analyzed_at
      ? (Date.now() - new Date(settings.last_ai_analyzed_at).getTime()) / (1000 * 60 * 60 * 24)
      : 999;

    const shouldRun =
      settings.tx_count_since_analysis >= 15 ||
      (daysSinceLast >= 7 && settings.tx_count_since_analysis >= 3);

    if (shouldRun) {
      await analyzeAndAdjustSchedule(userId, { force: false });
    }
  } catch (err) {
    console.error("HabitSchedulerAI logTransactionTime error:", err.message);
  }
}

/**
 * Xây dựng tóm tắt phân bố giờ ghi chép thực tế để gửi tới Gemini API.
 */
function buildDistributionSummary(logs) {
  const buckets = {
    morning: [], // 05:00 - 10:30
    noon: [],    // 10:31 - 15:00
    evening: [], // 15:01 - 22:30
    late: [],    // 22:31 - 04:59
  };

  for (const row of logs) {
    const mins = toMinutes(row.transaction_time);
    if (mins === null) continue;
    const isFood = row.category === "food";
    const entry = { time: row.transaction_time, mins, isFood, category: row.category };

    if (mins >= 5 * 60 && mins <= 10 * 60 + 30) buckets.morning.push(entry);
    else if (mins > 10 * 60 + 30 && mins <= 15 * 60) buckets.noon.push(entry);
    else if (mins > 15 * 60 && mins < 22 * 60 + 30) buckets.evening.push(entry);
    else buckets.late.push(entry);
  }

  const summarizeBucket = (arr) => {
    const foodArr = arr.filter((x) => x.isFood);
    const target = foodArr.length >= 2 ? foodArr : arr;
    if (target.length === 0) return { total: arr.length, foodCount: foodArr.length, avgTime: null, samples: [] };
    const avgMins = target.reduce((s, x) => s + x.mins, 0) / target.length;
    const hh = String(Math.floor(avgMins / 60)).padStart(2, "0");
    const mm = String(Math.round(avgMins % 60)).padStart(2, "0");
    return {
      total: arr.length,
      foodCount: foodArr.length,
      avgTime: `${hh}:${mm}`,
      samples: target.slice(0, 12).map((x) => x.time),
    };
  };

  return {
    totalLogs: logs.length,
    foodLogs: logs.filter((l) => l.category === "food").length,
    morning: summarizeBucket(buckets.morning),
    noon: summarizeBucket(buckets.noon),
    evening: summarizeBucket(buckets.evening),
    lateCount: buckets.late.length,
  };
}

/**
 * Fallback heuristic nếu chưa có GEMINI_API_KEY hoặc Gemini API lỗi.
 */
function heuristicSchedule(summary, currentSettings) {
  const shiftAfterMeal = (bucket, fallback) => {
    if (!bucket.avgTime) return fallback;
    const mins = toMinutes(bucket.avgTime);
    if (mins === null) return fallback;
    return sanitizeReminderTime(fromMinutes(mins + 12), fallback);
  };

  return {
    morning: {
      enabled: summary.totalLogs >= 8 ? summary.morning.total > 0 : currentSettings.morning_enabled,
      time: shiftAfterMeal(summary.morning, currentSettings.morning_time),
    },
    noon: {
      enabled: summary.totalLogs >= 8 ? summary.noon.total > 0 : currentSettings.noon_enabled,
      time: shiftAfterMeal(summary.noon, currentSettings.noon_time),
    },
    evening: {
      enabled: true, // Luôn giữ tối thiểu mốc tối nếu các mốc khác ít dữ liệu
      time: shiftAfterMeal(summary.evening, currentSettings.evening_time),
    },
    reasoning: "Điều chỉnh tự động dựa trên trung bình thời điểm ghi chép (+12 phút sau giờ ăn).",
    source: "heuristic",
  };
}

/**
 * Gọi Gemini API (Structured JSON) để phân tích giờ ăn uống / sinh hoạt thực tế
 * và dịch chuyển 3 mốc giờ nhắc dự phòng (sau bữa ăn 10-15 phút, ngoài giờ yên lặng 22:30-07:00).
 */
async function analyzeAndAdjustSchedule(userId, { force = false } = {}) {
  await ensureReminderTables();
  const currentSettings = await getOrCreateSettings(userId);

  const [logs] = await pool.query(
    `SELECT category, transaction_time, DATE_FORMAT(tx_date, '%Y-%m-%d') AS tx_date
     FROM tx_time_logs
     WHERE user_id = ? AND logged_at >= DATE_SUB(NOW(), INTERVAL 60 DAY)
     ORDER BY logged_at DESC
     LIMIT 120`,
    [userId]
  );

  if (logs.length === 0 && !force) {
    return { updated: false, settings: currentSettings, reason: "Chưa có dữ liệu lịch sử giờ ghi chép." };
  }

  const summary = buildDistributionSummary(logs);
  let aiResult = null;

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "your_gemini_api_key_here" && logs.length > 0) {
    const prompt = `Bạn là module HabitSchedulerAI cho ứng dụng tài chính sinh viên EduFin.
Nhiệm vụ: Phân tích phân bố giờ ghi chép giao dịch thực tế (đặc biệt danh mục Ăn uống) của người dùng để tối ưu 3 mốc giờ nhắc nhở dự phòng (Sáng, Trưa, Tối).

QUY TẮC BẮT BUỘC:
1. Mỗi mốc giờ nhắc phải đặt SAU giờ ăn uống/chi tiêu quen thuộc của người dùng khoảng 10–15 phút để nhắc đúng lúc rảnh tay.
2. Tuyệt đối KHÔNG đặt giờ nhắc trong khung giờ yên lặng 22:30 – 07:00 (mọi giờ hợp lệ phải từ 07:00 đến 22:29).
3. Nếu dữ liệu đủ nhiều (>= 8 giao dịch) và người dùng gần như không bao giờ chi tiêu/ăn uống ở một khung giờ nào đó (ví dụ: bỏ bữa sáng hoàn toàn, morning.total == 0), hãy đặt "enabled": false cho khung giờ đó.
4. Luôn giữ ít nhất mốc tối ("evening") ở trạng thái "enabled": true.
5. Định dạng giờ bắt buộc là "HH:MM" (24h).

KHUNG GIỜ HIỆN TẠI:
- Sáng: ${currentSettings.morning_time} (${currentSettings.morning_enabled ? "bật" : "tắt"})
- Trưa: ${currentSettings.noon_time} (${currentSettings.noon_enabled ? "bật" : "tắt"})
- Tối: ${currentSettings.evening_time} (${currentSettings.evening_enabled ? "bật" : "tắt"})

THỐNG KÊ GIỜ GHI CHÉP THỰC TẾ (60 ngày gần nhất):
${JSON.stringify(summary, null, 2)}

Trả về JSON thuần theo cấu trúc:
{
  "morning": { "enabled": boolean, "time": "HH:MM" },
  "noon": { "enabled": boolean, "time": "HH:MM" },
  "evening": { "enabled": boolean, "time": "HH:MM" },
  "reasoning": "1 câu tiếng Việt ngắn gọn giải thích lý do dịch chuyển giờ"
}`;

    const candidateModels = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-2.5-flash"];
    for (const model of candidateModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 300,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (res.ok && rawText) {
          const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
          const parsed = JSON.parse(cleaned);
          if (parsed?.morning && parsed?.noon && parsed?.evening) {
            aiResult = {
              morning: {
                enabled: Boolean(parsed.morning.enabled),
                time: sanitizeReminderTime(parsed.morning.time, currentSettings.morning_time),
              },
              noon: {
                enabled: Boolean(parsed.noon.enabled),
                time: sanitizeReminderTime(parsed.noon.time, currentSettings.noon_time),
              },
              evening: {
                enabled: true,
                time: sanitizeReminderTime(parsed.evening.time, currentSettings.evening_time),
              },
              reasoning: String(parsed.reasoning || "Đã tối ưu giờ nhắc theo thói quen ăn uống."),
              source: "gemini",
            };
            break;
          }
        }
      } catch (_) {}
    }
  }

  if (!aiResult) {
    aiResult = heuristicSchedule(summary, currentSettings);
  }

  await pool.query(
    `UPDATE user_reminder_settings
     SET morning_time = ?, morning_enabled = ?,
         noon_time = ?, noon_enabled = ?,
         evening_time = ?, evening_enabled = ?,
         last_ai_analyzed_at = NOW(),
         tx_count_since_analysis = 0
     WHERE user_id = ?`,
    [
      aiResult.morning.time,
      aiResult.morning.enabled ? 1 : 0,
      aiResult.noon.time,
      aiResult.noon.enabled ? 1 : 0,
      aiResult.evening.time,
      aiResult.evening.enabled ? 1 : 0,
      userId,
    ]
  );

  const updatedSettings = await getOrCreateSettings(userId);
  return {
    updated: true,
    settings: updatedSettings,
    reasoning: aiResult.reasoning,
    source: aiResult.source,
    summary,
  };
}

/**
 * Lấy trạng thái nhắc nhở hôm nay (kiểm tra điều kiện hôm qua == 0 giao dịch & hôm nay == 0 giao dịch).
 */
async function getReminderStatus(userId) {
  await ensureReminderTables();
  const settings = await getOrCreateSettings(userId);
  const todayVN = getVNDateStr(0);
  const yesterdayVN = getVNDateStr(-1);

  const [rows] = await pool.query(
    `SELECT
       SUM(CASE WHEN COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date) = ? THEN 1 ELSE 0 END) AS yesterday_count,
       SUM(CASE WHEN COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date) = ? THEN 1 ELSE 0 END) AS today_count
     FROM transactions
     WHERE user_id = ? AND COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date) IN (?, ?)`,
    [yesterdayVN, todayVN, userId, yesterdayVN, todayVN]
  );

  const yesterdayTxCount = Number(rows[0]?.yesterday_count) || 0;
  const todayTxCount = Number(rows[0]?.today_count) || 0;

  // Tính days_since_start (Ngày 1, 2, 3...) và streak hiện tại để xác định giai đoạn giảm tần suất
  const firstUsed = settings.first_used_date || todayVN;
  const [y1, m1, d1] = firstUsed.split("-").map(Number);
  const [y2, m2, d2] = todayVN.split("-").map(Number);
  const daysSinceStart = Math.max(
    1,
    Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000) + 1
  );

  const [dateRows] = await pool.query(
    `SELECT DISTINCT COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date) AS d
     FROM transactions
     WHERE user_id = ?
     ORDER BY d DESC
     LIMIT 35`,
    [userId]
  );
  const loggedDateSet = new Set(
    dateRows.map((row) =>
      row.d instanceof Date
        ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(row.d)
        : String(row.d || "").slice(0, 10)
    )
  );
  let currentStreak = 0;
  let offset = loggedDateSet.has(todayVN) ? 0 : -1;
  while (currentStreak < 35) {
    const checkDate = getVNDateStr(offset);
    if (loggedDateSet.has(checkDate)) {
      currentStreak += 1;
      offset -= 1;
    } else {
      break;
    }
  }

  // Kiểm tra đã ghi giao dịch sau 18:00 hôm nay chưa (cho Stage 1 anti-annoyance)
  const [after18Rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM tx_time_logs
     WHERE user_id = ? AND tx_date = ? AND transaction_time >= '18:00'`,
    [userId, todayVN]
  );
  const hasTxAfter18Today = Number(after18Rows[0]?.cnt || 0) > 0;

  let taperingStage = 3;
  let taperingLabel = "Chế độ thông minh · Chỉ nhắc khi bạn quên ghi";
  if (daysSinceStart <= 3 && currentStreak < 7) {
    taperingStage = 1;
    taperingLabel = `Giai đoạn tập thói quen (Ngày ${daysSinceStart}/7) · Sẽ tự động giảm tần suất`;
  } else if (daysSinceStart <= 7 && currentStreak < 7) {
    taperingStage = 2;
    taperingLabel = `Giai đoạn củng cố (Ngày ${daysSinceStart}/7) · Tối đa 1 lần buổi tối`;
  }

  const recoveryModeActive =
    taperingStage === 1
      ? todayTxCount < 2 && !hasTxAfter18Today
      : taperingStage === 2
      ? todayTxCount === 0
      : yesterdayTxCount === 0 && todayTxCount === 0;
  const eveningOnlyMode = taperingStage === 2 || (taperingStage === 3 && settings.consecutive_ignored_days >= 3);

  return {
    settings,
    tapering: {
      stage: taperingStage,
      days_since_start: daysSinceStart,
      current_streak: currentStreak,
      first_used_date: firstUsed,
      has_tx_after_18_today: hasTxAfter18Today,
      label: taperingLabel,
    },
    activity: {
      today_vn: todayVN,
      yesterday_vn: yesterdayVN,
      yesterday_tx_count: yesterdayTxCount,
      today_tx_count: todayTxCount,
      recovery_mode_active: recoveryModeActive,
      evening_only_mode: eveningOnlyMode,
    },
  };
}

module.exports = {
  DEFAULT_SCHEDULE,
  ensureReminderTables,
  getOrCreateSettings,
  logTransactionTime,
  analyzeAndAdjustSchedule,
  getReminderStatus,
  sanitizeReminderTime,
  getVNDateStr,
};
