const pool = require("../db");

let tableReady = false;

async function ensureAiUserProfileTable() {
  if (tableReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_user_profiles (
        user_id INT PRIMARY KEY,
        profile_json LONGTEXT NOT NULL,
        last_behavior_extracted_at DATETIME DEFAULT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    tableReady = true;
  } catch (err) {
    console.error("Lỗi khởi tạo bảng ai_user_profiles:", err.message);
  }
}

function createDefaultAiUserProfile() {
  return {
    auto_learn_enabled: true,
    ai_tone: "practical",
    user_custom_note: "",
    derived_signals: {
      peak_logging_hours: [],
      current_streak: 0,
      notification_fatigue: false,
      top_leak_category: null,
      highest_spend_day: null,
      needs_wants_ratio: "50/50",
      weekly_spend_trend: "stable",
      living_context: "unknown",
      total_fixed_commitments: 0,
      upcoming_due_days: [],
      on_time_bill_rate: 100,
      current_budget_tier: "safe",
      frequently_exceeded_categories: [],
      friction_override_count: 0,
      active_budget_method: "60/10/5/5/20",
      priority_wishlist: [],
      savings_jar_balance: 0,
      income_saving_habit: "unknown",
    },
    chat_facts: {
      income_stability: "unknown",
      primary_goal_focus: null,
      spending_context_notes: [],
    },
    memory_chips: [],
    dismissed_memory_keys: [],
    micro_profiling_meta: {
      last_asked_at: null,
      asked_topic_keys: [],
      skipped_topic_keys: [],
    },
    last_synced_at: null,
  };
}

async function getAiUserProfile(userId) {
  await ensureAiUserProfileTable();
  try {
    const [rows] = await pool.query(
      "SELECT profile_json, last_behavior_extracted_at FROM ai_user_profiles WHERE user_id = ?",
      [userId]
    );
    if (rows.length === 0) {
      return { profile: createDefaultAiUserProfile(), lastBehaviorExtractedAt: null };
    }
    const parsed = JSON.parse(rows[0].profile_json);
    return {
      profile: { ...createDefaultAiUserProfile(), ...parsed },
      lastBehaviorExtractedAt: rows[0].last_behavior_extracted_at,
    };
  } catch {
    return { profile: createDefaultAiUserProfile(), lastBehaviorExtractedAt: null };
  }
}

async function saveAiUserProfile(userId, profile) {
  await ensureAiUserProfileTable();
  const payload = JSON.stringify(profile || createDefaultAiUserProfile());
  await pool.query(
    `INSERT INTO ai_user_profiles (user_id, profile_json)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE profile_json = VALUES(profile_json)`,
    [userId, payload]
  );
  return profile;
}

/**
 * buildPersonalizedSystemContext(aiUserProfile)
 * Định dạng key-value siêu gọn (< 300 từ) để nối vào systemInstruction của mọi lời gọi Gemini API.
 */
function buildPersonalizedSystemContext(aiUserProfile) {
  const p = { ...createDefaultAiUserProfile(), ...(aiUserProfile || {}) };
  const toneGuide = {
    gentle: "Nhẹ nhàng, đồng cảm, khích lệ, không phán xét.",
    practical: "Thực tế, ngắn gọn, đi thẳng vào giải pháp khả thi.",
    strict: "Thẳng thắn, kỷ luật, nhắc nhở rõ ràng khi vượt hạn mức.",
  }[p.ai_tone] || "Thực tế, ngắn gọn, đi thẳng vào giải pháp khả thi.";

  const lines = [
    `[AI_PROFILE_CONTEXT]`,
    `tone: ${p.ai_tone || "practical"} (${toneGuide})`,
  ];

  if (p.user_custom_note) {
    lines.push(`user_note: ${String(p.user_custom_note).slice(0, 150)}`);
  }

  if (p.auto_learn_enabled !== false) {
    const d = p.derived_signals || {};
    const cf = p.chat_facts || {};
    lines.push(
      `streak_days: ${d.current_streak || 0} | peak_hours: ${(d.peak_logging_hours || []).join(",") || "none"} | notif_fatigue: ${Boolean(d.notification_fatigue)}`
    );
    lines.push(
      `weekly: leak=${d.top_leak_category || "none"}, peak_day=${d.highest_spend_day || "none"}, needs_wants=${d.needs_wants_ratio || "50/50"}, trend=${d.weekly_spend_trend || "stable"}`
    );
    lines.push(
      `fixed_bills: living=${d.living_context || "unknown"}, total=${d.total_fixed_commitments || 0}d, due_days=[${(d.upcoming_due_days || []).join(",")}], on_time=${d.on_time_bill_rate ?? 100}%`
    );
    lines.push(
      `budget_alert: tier=${d.current_budget_tier || "safe"}, exceeded=[${(d.frequently_exceeded_categories || []).join(",")}], want_overrides=${d.friction_override_count || 0}`
    );
    lines.push(
      `plan_jar: method=${d.active_budget_method || "60/10/5/5/20"}, jar=${d.savings_jar_balance || 0}d, save_habit=${d.income_saving_habit || "unknown"}, wishlist=[${(d.priority_wishlist || []).join(",")}]`
    );
    lines.push(
      `chat_facts: income=${cf.income_stability || "unknown"}, goal=${cf.primary_goal_focus || "none"}, notes=[${(cf.spending_context_notes || []).join("; ")}]`
    );
  }

  lines.push(
    `RULE: Tuân thủ tuyệt đối giọng điệu (${p.ai_tone || "practical"}). Khi đưa lời khuyên, lồng ghép lý do cá nhân hóa tự nhiên trong 1 vế câu dựa trên dữ liệu trên (ví dụ: "Vì sắp đến ngày đóng tiền trọ và cuối tuần bạn hay chi cao hơn..."), tuyệt đối không liệt kê raw JSON hay tạo cảm giác đang giám sát người dùng.`
  );

  return lines.join("\n");
}

/**
 * BehaviorMemoryExtractorAI — Gemini API Structured JSON
 * Chỉ kích hoạt tối đa 1 lần/tuần (cùng Báo cáo tuần) HOẶC khi force = true (sau khi trả lời micro-profiling trong Chat).
 * Trả về tối đa 2 nhận định hành vi ngắn gọn mới (< 8 từ) không trùng derived_signals và dismissed_memory_keys.
 */
async function extractBehaviorMemoriesAI(userId, { summaryText = "", force = false } = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") return [];

  const { profile, lastBehaviorExtractedAt } = await getAiUserProfile(userId);
  if (profile.auto_learn_enabled === false) return [];

  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  if (!force && lastBehaviorExtractedAt) {
    const elapsed = Date.now() - new Date(lastBehaviorExtractedAt).getTime();
    if (elapsed < ONE_WEEK_MS) return [];
  }

  const dismissed = new Set(profile.dismissed_memory_keys || []);
  const existingChips = (profile.memory_chips || []).map((c) => c.label).join("; ");
  const prompt = `Bạn là BehaviorMemoryExtractorAI cho app EduFin.
Dựa vào hồ sơ tín hiệu và tóm tắt tuần dưới đây, hãy rút ra TỐI ĐA 2 nhận định hành vi ngắn gọn MỚI (mỗi label dưới 8 từ tiếng Việt, dễ đọc).
KHÔNG lặp lại các mục đã có trong derived_signals hoặc memory_chips hiện tại.

TÍN HIỆU HIỆN TẠI:
${buildPersonalizedSystemContext(profile)}
CHIPS HIỆN CÓ: ${existingChips || "Chưa có"}
TÓM TẮT MỚI: ${String(summaryText || "Không có").slice(0, 400)}

Trả về JSON thuần theo schema:
{
  "insights": [
    { "key": "behavior_slug_ngan", "label": "Nhận định ngắn dưới 8 từ" }
  ]
}`;

  const candidateModels = ["gemini-3.5-flash-lite", "gemini-3.6-flash"];
  let parsed = null;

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
              temperature: 0.2,
              maxOutputTokens: 200,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (res.ok && rawText) {
        parsed = JSON.parse(
          rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim()
        );
        break;
      }
    } catch (_) {}
  }

  if (!parsed || !Array.isArray(parsed.insights)) return [];

  const added = [];
  let updatedChips = [...(profile.memory_chips || [])];
  const now = Date.now();

  for (const item of parsed.insights.slice(0, 2)) {
    const key = String(item?.key || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "_")
      .slice(0, 32);
    const label = String(item?.label || "").trim().slice(0, 60);
    if (!key || !label || dismissed.has(key)) continue;
    if (updatedChips.some((c) => c.key === key || c.label.toLowerCase() === label.toLowerCase())) {
      continue;
    }

    const chip = {
      id: `chip_${key}`,
      key,
      label,
      source: "behavior",
      updated_at: now,
    };
    updatedChips = [chip, ...updatedChips].slice(0, 8);
    added.push(chip);
  }

  if (added.length > 0) {
    const nextProfile = { ...profile, memory_chips: updatedChips };
    await saveAiUserProfile(userId, nextProfile);
  }

  await pool.query(
    "UPDATE ai_user_profiles SET last_behavior_extracted_at = NOW() WHERE user_id = ?",
    [userId]
  ).catch(() => {});

  return added;
}

module.exports = {
  ensureAiUserProfileTable,
  createDefaultAiUserProfile,
  getAiUserProfile,
  saveAiUserProfile,
  buildPersonalizedSystemContext,
  extractBehaviorMemoriesAI,
};
