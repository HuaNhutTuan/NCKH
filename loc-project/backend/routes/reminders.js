const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const {
  DEFAULT_SCHEDULE,
  ensureReminderTables,
  getOrCreateSettings,
  analyzeAndAdjustSchedule,
  getReminderStatus,
  sanitizeReminderTime,
  getVNDateStr,
} = require("../services/habitSchedulerAI");

const router = express.Router();
router.use(requireAuth);

// GET /api/reminders/status — Lấy cấu hình nhắc nhở + trạng thái Recovery Mode hôm nay
router.get("/status", async (req, res) => {
  try {
    const data = await getReminderStatus(req.userId);
    res.json(data);
  } catch (err) {
    console.error("Lỗi lấy trạng thái nhắc nhở:", err);
    res.status(500).json({ error: "Không thể tải trạng thái nhắc nhở." });
  }
});

// PUT /api/reminders/settings — Cập nhật cài đặt Web Notification & khung giờ dự phòng
router.put("/settings", async (req, res) => {
  try {
    await ensureReminderTables();
    const current = await getOrCreateSettings(req.userId);

    const enabled = req.body.enabled !== undefined ? Boolean(req.body.enabled) : current.enabled;
    const ai_auto_adjust =
      req.body.ai_auto_adjust !== undefined ? Boolean(req.body.ai_auto_adjust) : current.ai_auto_adjust;

    const morning_time = sanitizeReminderTime(
      req.body.morning_time,
      current.morning_time || DEFAULT_SCHEDULE.morning_time
    );
    const noon_time = sanitizeReminderTime(
      req.body.noon_time,
      current.noon_time || DEFAULT_SCHEDULE.noon_time
    );
    const evening_time = sanitizeReminderTime(
      req.body.evening_time,
      current.evening_time || DEFAULT_SCHEDULE.evening_time
    );

    const morning_enabled =
      req.body.morning_enabled !== undefined ? Boolean(req.body.morning_enabled) : current.morning_enabled;
    const noon_enabled =
      req.body.noon_enabled !== undefined ? Boolean(req.body.noon_enabled) : current.noon_enabled;
    const evening_enabled =
      req.body.evening_enabled !== undefined ? Boolean(req.body.evening_enabled) : current.evening_enabled;

    await pool.query(
      `INSERT INTO user_reminder_settings
         (user_id, enabled, ai_auto_adjust, morning_time, morning_enabled, noon_time, noon_enabled, evening_time, evening_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         enabled = VALUES(enabled),
         ai_auto_adjust = VALUES(ai_auto_adjust),
         morning_time = VALUES(morning_time),
         morning_enabled = VALUES(morning_enabled),
         noon_time = VALUES(noon_time),
         noon_enabled = VALUES(noon_enabled),
         evening_time = VALUES(evening_time),
         evening_enabled = VALUES(evening_enabled)`,
      [
        req.userId,
        enabled ? 1 : 0,
        ai_auto_adjust ? 1 : 0,
        morning_time,
        morning_enabled ? 1 : 0,
        noon_time,
        noon_enabled ? 1 : 0,
        evening_time,
        evening_enabled ? 1 : 0,
      ]
    );

    const status = await getReminderStatus(req.userId);
    res.json(status);
  } catch (err) {
    console.error("Lỗi cập nhật cài đặt nhắc nhở:", err);
    res.status(500).json({ error: "Không thể lưu cài đặt nhắc nhở." });
  }
});

// POST /api/reminders/analyze — Chạy HabitSchedulerAI phân tích thói quen ăn uống & điều chỉnh khung giờ
router.post("/analyze", async (req, res) => {
  try {
    const result = await analyzeAndAdjustSchedule(req.userId, { force: true });
    res.json(result);
  } catch (err) {
    console.error("Lỗi phân tích HabitSchedulerAI:", err);
    res.status(500).json({ error: "Không thể phân tích thói quen giờ nhắc." });
  }
});

// POST /api/reminders/interaction — Ghi nhận tương tác hoặc ngày bị bỏ qua (quản lý giới hạn 3 ngày liên tiếp)
router.post("/interaction", async (req, res) => {
  try {
    await ensureReminderTables();
    const { action } = req.body; // "interacted" | "ignored_day"
    const todayVN = getVNDateStr(0);

    if (action === "interacted") {
      await pool.query(
        `INSERT INTO user_reminder_settings (user_id, consecutive_ignored_days)
         VALUES (?, 0)
         ON DUPLICATE KEY UPDATE consecutive_ignored_days = 0`,
        [req.userId]
      );
    } else if (action === "ignored_day") {
      const settings = await getOrCreateSettings(req.userId);
      if (settings.last_recovery_date !== todayVN) {
        await pool.query(
          `INSERT INTO user_reminder_settings (user_id, consecutive_ignored_days, last_recovery_date)
           VALUES (?, 1, ?)
           ON DUPLICATE KEY UPDATE
             consecutive_ignored_days = consecutive_ignored_days + 1,
             last_recovery_date = VALUES(last_recovery_date)`,
          [req.userId, todayVN]
        );
      }
    }

    const status = await getReminderStatus(req.userId);
    res.json(status);
  } catch (err) {
    console.error("Lỗi cập nhật tương tác nhắc nhở:", err);
    res.status(500).json({ error: "Không thể cập nhật trạng thái tương tác." });
  }
});

module.exports = router;
