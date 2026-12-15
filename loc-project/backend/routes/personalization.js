const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const {
  ensurePersonalizationTables,
  getUserPersonalizationData,
} = require("../services/personalization");
const {
  getAiUserProfile,
  saveAiUserProfile,
  extractBehaviorMemoriesAI,
} = require("../services/aiUserProfile");

const router = express.Router();
router.use(requireAuth);

const VALID_RISK = new Set(["conservative", "balanced", "flexible"]);
const VALID_STYLE = new Set(["socratic", "gentle", "direct"]);
const VALID_MEM_CATS = new Set([
  "financial_capacity",
  "habit",
  "goal",
  "preference",
  "context",
]);

// GET /api/personalization — Lấy hồ sơ cá nhân, trí nhớ AI và tóm tắt năng lực/thói quen
router.get("/", async (req, res) => {
  try {
    const data = await getUserPersonalizationData(req.userId);
    res.json({
      profile: data.profile,
      memories: data.memories,
      insights: {
        financial: data.financial,
        habits: data.habits,
      },
    });
  } catch (err) {
    console.error("Lỗi tải dữ liệu cá nhân hóa:", err);
    res.status(500).json({ error: "Không thể tải hồ sơ cá nhân hóa AI." });
  }
});

// PUT /api/personalization/profile — Cập nhật hồ sơ tài chính & phong cách tư vấn
router.put("/profile", async (req, res) => {
  try {
    await ensurePersonalizationTables();

    const {
      occupation = "",
      living_situation = "",
      income_source = "",
      monthly_income_estimate = 0,
      financial_goal = "",
      saving_target_amount = 0,
      risk_tolerance = "balanced",
      spending_habits_note = "",
      communication_style = "socratic",
    } = req.body || {};

    const cleanOccupation = String(occupation || "").trim().slice(0, 100);
    const cleanLiving = String(living_situation || "").trim().slice(0, 100);
    const cleanIncomeSource = String(income_source || "").trim().slice(0, 150);
    const cleanMonthlyIncome = Math.max(0, Number(monthly_income_estimate) || 0);
    const cleanGoal = String(financial_goal || "").trim().slice(0, 255);
    const cleanSavingTarget = Math.max(0, Number(saving_target_amount) || 0);
    const cleanRisk = VALID_RISK.has(risk_tolerance) ? risk_tolerance : "balanced";
    const cleanHabitsNote = String(spending_habits_note || "").trim().slice(0, 1500);
    const cleanStyle = VALID_STYLE.has(communication_style)
      ? communication_style
      : "socratic";

    await pool.query(
      `INSERT INTO user_profiles (
        user_id, occupation, living_situation, income_source, monthly_income_estimate,
        financial_goal, saving_target_amount, risk_tolerance, spending_habits_note, communication_style
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        occupation = VALUES(occupation),
        living_situation = VALUES(living_situation),
        income_source = VALUES(income_source),
        monthly_income_estimate = VALUES(monthly_income_estimate),
        financial_goal = VALUES(financial_goal),
        saving_target_amount = VALUES(saving_target_amount),
        risk_tolerance = VALUES(risk_tolerance),
        spending_habits_note = VALUES(spending_habits_note),
        communication_style = VALUES(communication_style)`,
      [
        req.userId,
        cleanOccupation,
        cleanLiving,
        cleanIncomeSource,
        cleanMonthlyIncome,
        cleanGoal,
        cleanSavingTarget,
        cleanRisk,
        cleanHabitsNote,
        cleanStyle,
      ]
    );

    res.json({
      profile: {
        occupation: cleanOccupation,
        living_situation: cleanLiving,
        income_source: cleanIncomeSource,
        monthly_income_estimate: cleanMonthlyIncome,
        financial_goal: cleanGoal,
        saving_target_amount: cleanSavingTarget,
        risk_tolerance: cleanRisk,
        spending_habits_note: cleanHabitsNote,
        communication_style: cleanStyle,
      },
      message: "Đã cập nhật hồ sơ cá nhân hóa AI!",
    });
  } catch (err) {
    console.error("Lỗi lưu hồ sơ cá nhân hóa:", err);
    res.status(500).json({ error: "Không thể lưu hồ sơ cá nhân hóa AI." });
  }
});

// POST /api/personalization/memories — Người dùng chủ động thêm thông tin để AI ghi nhớ
router.post("/memories", async (req, res) => {
  try {
    await ensurePersonalizationTables();
    const { category = "context", fact } = req.body || {};
    const cleanFact = String(fact || "").trim().slice(0, 450);

    if (cleanFact.length < 3) {
      return res.status(400).json({ error: "Nội dung ghi nhớ cần ít nhất 3 ký tự." });
    }

    const cleanCat = VALID_MEM_CATS.has(category) ? category : "context";
    const [result] = await pool.query(
      "INSERT INTO user_memories (user_id, category, fact, source, confidence) VALUES (?, ?, ?, 'manual', 100)",
      [req.userId, cleanCat, cleanFact]
    );

    res.status(201).json({
      memory: {
        id: result.insertId,
        category: cleanCat,
        fact: cleanFact,
        source: "manual",
        confidence: 100,
      },
    });
  } catch (err) {
    console.error("Lỗi thêm trí nhớ AI:", err);
    res.status(500).json({ error: "Không thể lưu ghi nhớ mới." });
  }
});

// DELETE /api/personalization/memories/:id — Xóa một ghi nhớ cụ thể
router.delete("/memories/:id", async (req, res) => {
  try {
    await ensurePersonalizationTables();
    const [result] = await pool.query(
      "DELETE FROM user_memories WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Không tìm thấy ghi nhớ." });
    }
    res.json({ success: true });
  } catch (err) {
    console.error("Lỗi xóa trí nhớ AI:", err);
    res.status(500).json({ error: "Không thể xóa ghi nhớ." });
  }
});

// DELETE /api/personalization/memories — Xóa toàn bộ trí nhớ AI của người dùng
router.delete("/memories", async (req, res) => {
  try {
    await ensurePersonalizationTables();
    await pool.query("DELETE FROM user_memories WHERE user_id = ?", [req.userId]);
    res.json({ success: true });
  } catch (err) {
    console.error("Lỗi xóa toàn bộ trí nhớ AI:", err);
    res.status(500).json({ error: "Không thể xóa trí nhớ." });
  }
});

// GET /api/personalization/ai-profile — Lấy ai_user_profile gọn nhẹ
router.get("/ai-profile", async (req, res) => {
  try {
    const { profile } = await getAiUserProfile(req.userId);
    res.json({ ai_user_profile: profile });
  } catch (err) {
    console.error("Lỗi tải ai_user_profile:", err);
    res.status(500).json({ error: "Không thể tải hồ sơ AI." });
  }
});

// PUT /api/personalization/ai-profile — Lưu đồng bộ ai_user_profile
router.put("/ai-profile", async (req, res) => {
  try {
    const incoming = req.body?.ai_user_profile || req.body;
    if (!incoming || typeof incoming !== "object") {
      return res.status(400).json({ error: "Dữ liệu ai_user_profile không hợp lệ." });
    }
    const saved = await saveAiUserProfile(req.userId, incoming);
    res.json({ ai_user_profile: saved });
  } catch (err) {
    console.error("Lỗi lưu ai_user_profile:", err);
    res.status(500).json({ error: "Không thể lưu hồ sơ AI." });
  }
});

// POST /api/personalization/ai-profile/extract — Kích hoạt BehaviorMemoryExtractorAI (structured JSON)
router.post("/ai-profile/extract", async (req, res) => {
  try {
    const { summaryText = "", force = false } = req.body || {};
    const added = await extractBehaviorMemoriesAI(req.userId, { summaryText, force: Boolean(force) });
    const { profile } = await getAiUserProfile(req.userId);
    res.json({ added, ai_user_profile: profile });
  } catch (err) {
    console.error("Lỗi trích xuất hành vi AI:", err);
    res.status(500).json({ error: "Không thể trích xuất nhận định hành vi." });
  }
});

module.exports = router;
