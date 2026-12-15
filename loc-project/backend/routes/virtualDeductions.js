const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const VN_TZ = "Asia/Ho_Chi_Minh";

function getTodayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: VN_TZ }).format(new Date());
}

function getCurrentMonthVN() {
  return getTodayVN().slice(0, 7); // YYYY-MM
}

function formatDeduction(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category || "housing",
    expected_amount: Number(row.expected_amount) || 0,
    due_day: row.due_day !== null && row.due_day !== undefined ? Number(row.due_day) : null,
    nature: row.nature || "need",
    housing_context: row.housing_context || null,
    is_recurring: Boolean(row.is_recurring),
    status: row.status || "reserved",
    cycle_month: row.cycle_month,
    paid_amount: row.paid_amount !== null ? Number(row.paid_amount) : null,
    paid_at: row.paid_at || null,
    tx_id: row.tx_id || null,
  };
}

let vdSchemaMigrated = false;
async function ensureNullableDueDay() {
  if (vdSchemaMigrated) return;
  try {
    await pool.query("ALTER TABLE virtual_deductions MODIFY COLUMN due_day INT NULL DEFAULT NULL");
    vdSchemaMigrated = true;
  } catch {
    vdSchemaMigrated = true;
  }
}

function parseOptionalDueDay(val) {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(31, Math.max(1, Math.round(num)));
}

// Rule-based fallback khi chưa có GEMINI_API_KEY hoặc API tạm lỗi
function fallbackDetectRecurring(candidates = []) {
  const fixedKeywords = [
    { kw: ["trọ", "tiền nhà", "thuê nhà", "ktx", "ký túc"], name: "Tiền thuê trọ / KTX", tag: "Thiết yếu", round: 50000 },
    { kw: ["điện", "tiền điện"], name: "Tiền điện", tag: "Thiết yếu", round: 10000 },
    { kw: ["nước", "tiền nước"], name: "Tiền nước", tag: "Thiết yếu", round: 10000 },
    { kw: ["wifi", "internet", "mạng"], name: "Wifi / Internet", tag: "Thiết yếu", round: 10000 },
    { kw: ["gửi xe", "giữ xe"], name: "Gửi xe tháng", tag: "Thiết yếu", round: 10000 },
    { kw: ["4g", "5g", "data", "điện thoại", "cước"], name: "Gói cước 4G / Data", tag: "Thiết yếu", round: 10000 },
    { kw: ["spotify", "icloud", "canva", "netflix", "youtube", "chatgpt", "ai"], name: "Gói đăng ký số", tag: "Mong muốn", round: 10000 },
    { kw: ["gym", "clb", "học phí", "quỹ lớp"], name: "Phí định kỳ / CLB", tag: "Thiết yếu", round: 10000 },
  ];

  const found = [];
  const usedNames = new Set();

  for (const tx of candidates) {
    const note = String(tx.note || "").toLowerCase();
    for (const rule of fixedKeywords) {
      if (rule.kw.some((k) => note.includes(k)) && !usedNames.has(rule.name)) {
        usedNames.add(rule.name);
        const amt = Number(tx.amount) || 0;
        const rounded = Math.ceil((amt * 1.08) / rule.round) * rule.round;
        const day = Number(String(tx.date || "").slice(8, 10)) || 5;
        found.push({
          id: `ai_${rule.name.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${day}`,
          name: rule.name,
          suggested_amount: rounded > 0 ? rounded : amt,
          estimated_due_day: Math.min(31, Math.max(1, day)),
          tag: rule.tag,
          reason: `Khoản chi cố định phát hiện ngày ${String(day).padStart(2, "0")}`,
        });
        break;
      }
    }
    if (found.length >= 4) break;
  }

  return found;
}

// GET /api/virtual-deductions — Lấy danh sách Khấu trừ ảo & tự động gia hạn chu kỳ tháng mới
router.get("/", async (req, res) => {
  try {
    await ensureNullableDueDay();
    const currentMonth = getCurrentMonthVN();

    // Tự động khởi tạo lại trạng thái 'reserved' cho các khoản lặp lại khi sang tháng mới
    await pool.query(
      `UPDATE virtual_deductions
       SET status = 'reserved', cycle_month = ?, paid_amount = NULL, paid_at = NULL, tx_id = NULL
       WHERE user_id = ? AND is_recurring = 1 AND cycle_month <> ?`,
      [currentMonth, req.userId, currentMonth]
    );

    const [rows] = await pool.query(
      "SELECT * FROM virtual_deductions WHERE user_id = ? ORDER BY status ASC, due_day ASC, id ASC",
      [req.userId]
    );

    let aiState = { suggestions: [], dismissed: [], last_tx_count: 0, last_scanned_at: null };
    try {
      const [aiRows] = await pool.query(
        "SELECT suggestions_json, dismissed_json, last_tx_count, last_scanned_at FROM recurring_ai_state WHERE user_id = ?",
        [req.userId]
      );
      if (aiRows.length > 0) {
        aiState = {
          suggestions: aiRows[0].suggestions_json ? JSON.parse(aiRows[0].suggestions_json) : [],
          dismissed: aiRows[0].dismissed_json ? JSON.parse(aiRows[0].dismissed_json) : [],
          last_tx_count: Number(aiRows[0].last_tx_count) || 0,
          last_scanned_at: aiRows[0].last_scanned_at || null,
        };
      }
    } catch {}

    res.json({
      deductions: rows.map(formatDeduction),
      cycle_month: currentMonth,
      ai_state: aiState,
    });
  } catch (err) {
    console.error("Lỗi tải virtual_deductions:", err.message);
    res.status(500).json({ error: "Không thể tải danh sách khấu trừ ảo." });
  }
});

// POST /api/virtual-deductions — Thêm 1 hoặc nhiều khoản Khấu trừ ảo (từ khảo sát hoặc thêm tay)
router.post("/", async (req, res) => {
  try {
    await ensureNullableDueDay();
    const currentMonth = getCurrentMonthVN();
    const items = Array.isArray(req.body.items) ? req.body.items : [req.body];
    const created = [];

    for (const item of items) {
      const name = String(item.name || "").trim().slice(0, 120);
      const expectedAmount = Number(item.expected_amount);
      const dueDay = parseOptionalDueDay(item.due_day);
      const nature = ["need", "want", "saving"].includes(item.nature) ? item.nature : "need";
      const category = String(item.category || "housing").slice(0, 50);
      const housingContext = item.housing_context ? String(item.housing_context).slice(0, 30) : null;
      const isRecurring = item.is_recurring === false ? 0 : 1;

      if (!name || !expectedAmount || expectedAmount <= 0) continue;

      const [result] = await pool.query(
        `INSERT INTO virtual_deductions
         (user_id, name, category, expected_amount, due_day, nature, housing_context, is_recurring, status, cycle_month)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'reserved', ?)`,
        [req.userId, name, category, expectedAmount, dueDay, nature, housingContext, isRecurring, currentMonth]
      );

      const [rows] = await pool.query("SELECT * FROM virtual_deductions WHERE id = ?", [result.insertId]);
      if (rows[0]) created.push(formatDeduction(rows[0]));
    }

    if (created.length === 0) {
      return res.status(400).json({ error: "Vui lòng nhập tên khoản chi và số tiền hợp lệ." });
    }

    res.status(201).json({
      deduction: created[0],
      deductions: created,
    });
  } catch (err) {
    console.error("Lỗi tạo virtual_deduction:", err.message);
    res.status(500).json({ error: "Không thể lưu khoản khấu trừ ảo." });
  }
});

// PUT /api/virtual-deductions/:id — Cập nhật khoản Khấu trừ ảo
router.put("/:id", async (req, res) => {
  try {
    const [existing] = await pool.query(
      "SELECT * FROM virtual_deductions WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy khoản khấu trừ ảo." });
    }

    const cur = existing[0];
    const name = req.body.name !== undefined ? String(req.body.name).trim().slice(0, 120) : cur.name;
    const expectedAmount = req.body.expected_amount !== undefined ? Number(req.body.expected_amount) : Number(cur.expected_amount);
    const dueDay = req.body.due_day !== undefined ? parseOptionalDueDay(req.body.due_day) : cur.due_day;
    const nature = ["need", "want", "saving"].includes(req.body.nature) ? req.body.nature : cur.nature;
    const category = req.body.category ? String(req.body.category).slice(0, 50) : cur.category;

    if (!name || expectedAmount <= 0) {
      return res.status(400).json({ error: "Tên và số tiền phải hợp lệ." });
    }

    await pool.query(
      "UPDATE virtual_deductions SET name = ?, category = ?, expected_amount = ?, due_day = ?, nature = ? WHERE id = ? AND user_id = ?",
      [name, category, expectedAmount, dueDay, nature, req.params.id, req.userId]
    );

    const [updated] = await pool.query("SELECT * FROM virtual_deductions WHERE id = ?", [req.params.id]);
    res.json({ deduction: formatDeduction(updated[0]) });
  } catch (err) {
    console.error("Lỗi cập nhật virtual_deduction:", err.message);
    res.status(500).json({ error: "Không thể cập nhật khoản khấu trừ ảo." });
  }
});

// DELETE /api/virtual-deductions/:id — Xóa khoản Khấu trừ ảo
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM virtual_deductions WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Không tìm thấy khoản khấu trừ ảo." });
    }
    res.json({ success: true });
  } catch (err) {
    console.error("Lỗi xóa virtual_deduction:", err.message);
    res.status(500).json({ error: "Không thể xóa khoản khấu trừ ảo." });
  }
});

// POST /api/virtual-deductions/:id/pay — Xác nhận đã đóng 1 chạm & hoàn trả phần dư (Buffer Refund)
router.post("/:id/pay", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT * FROM virtual_deductions WHERE id = ? AND user_id = ? FOR UPDATE",
      [req.params.id, req.userId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Không tìm thấy khoản khấu trừ ảo." });
    }

    const item = rows[0];
    if (item.status === "paid") {
      await conn.rollback();
      return res.status(400).json({ error: "Khoản này đã được thanh toán trong tháng này." });
    }

    const actualAmount = Number(req.body.actual_amount ?? item.expected_amount);
    if (!actualAmount || actualAmount <= 0) {
      await conn.rollback();
      return res.status(400).json({ error: "Số tiền thực tế phải lớn hơn 0." });
    }

    const todayVN = getTodayVN();
    const currentMonth = todayVN.slice(0, 7);
    const txNature = item.nature === "want" ? "want" : "need";
    const txNote = `Chi cố định: ${item.name}`;

    // Ghi nhận 1 giao dịch chi tiêu thực tế gắn cờ is_virtual_deduction = 1
    const [txRes] = await conn.query(
      `INSERT INTO transactions (user_id, type, category, amount, note, nature, tx_date, logged_date, is_virtual_deduction)
       VALUES (?, 'expense', ?, ?, ?, ?, ?, ?, 1)`,
      [req.userId, item.category || "housing", actualAmount, txNote, txNature, todayVN, todayVN]
    );

    // Chuyển trạng thái sang 'paid' (không còn nằm trong Virtual_Reserved)
    await conn.query(
      `UPDATE virtual_deductions
       SET status = 'paid', cycle_month = ?, paid_amount = ?, paid_at = ?, tx_id = ?
       WHERE id = ? AND user_id = ?`,
      [currentMonth, actualAmount, todayVN, txRes.insertId, item.id, req.userId]
    );

    await conn.commit();

    const [updatedRows] = await pool.query("SELECT * FROM virtual_deductions WHERE id = ?", [item.id]);
    const bufferRefund = Math.max(0, Math.round(Number(item.expected_amount) - actualAmount));

    res.json({
      deduction: formatDeduction(updatedRows[0]),
      transaction: {
        id: txRes.insertId,
        type: "expense",
        category: item.category || "housing",
        amount: actualAmount,
        note: txNote,
        nature: txNature,
        date: todayVN,
        transaction_date: todayVN,
        logged_date: todayVN,
        is_virtual_deduction: true,
      },
      buffer_refund: bufferRefund,
    });
  } catch (err) {
    await conn.rollback();
    console.error("Lỗi xác nhận thanh toán khấu trừ ảo:", err.message);
    res.status(500).json({ error: "Không thể xác nhận thanh toán." });
  } finally {
    conn.release();
  }
});

// POST /api/virtual-deductions/detect-ai — RecurringExpenseDetectorAI qua Gemini API (JSON Schema)
router.post("/detect-ai", async (req, res) => {
  try {
    const { candidates = [], existingNames = [], dismissedIds = [], txCount = 0 } = req.body;

    if (!Array.isArray(candidates) || candidates.length === 0) {
      return res.json({ suggestions: [], source: "empty" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let suggestions = null;
    let source = "fallback";

    if (apiKey && apiKey !== "your_gemini_api_key_here") {
      const prompt = `Bạn là RecurringExpenseDetectorAI cho ứng dụng tài chính sinh viên EduFin.
Phân tích danh sách giao dịch chi tiêu 60 ngày gần nhất dưới đây để phát hiện các khoản chi cố định / hóa đơn định kỳ hàng tháng:

Dữ liệu giao dịch (đã lọc bỏ khoản đã giữ chỗ & đã bỏ qua):
${JSON.stringify(candidates.slice(0, 80))}

Các khoản đã có trong Khấu trừ ảo (KHÔNG gợi ý trùng): ${JSON.stringify(existingNames)}

Nhiệm vụ:
1. Phát hiện lặp lại theo chu kỳ: giao dịch tương tự xuất hiện quanh cùng ngày trong tháng (±3 ngày) qua 2 tháng với số tiền bằng hoặc chênh ±15%.
2. Phát hiện sớm qua ngữ nghĩa (Single-Cycle Fixed Bill Detection): dù mới xuất hiện 1 lần nhưng mang bản chất hóa đơn cố định sinh viên (tiền trọ, tiền nhà, KTX, điện, nước, wifi, gửi xe tháng, gói 4G/data, Spotify/iCloud/Canva/AI, tiền học/quỹ lớp).
3. Tính mức dự phòng đề xuất: với điện/nước có thể dao động nhẹ, làm tròn lên mức trần an toàn (vd 132000 -> 150000).
4. Mỗi phần tử trong mảng "suggestions" BẮT BUỘC có đúng:
   - id (string duy nhất, không dấu, vd "ai_tien_tro_5")
   - name (string ngắn gọn, vd "Tiền thuê trọ")
   - suggested_amount (number)
   - estimated_due_day (integer 1..31)
   - tag ("Thiết yếu" hoặc "Mong muốn")
   - reason (1 câu ngắn dưới 12 từ giải thích lý do)`;

      const responseSchema = {
        type: "OBJECT",
        properties: {
          suggestions: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                id: { type: "STRING" },
                name: { type: "STRING" },
                suggested_amount: { type: "NUMBER" },
                estimated_due_day: { type: "INTEGER" },
                tag: { type: "STRING", enum: ["Thiết yếu", "Mong muốn"] },
                reason: { type: "STRING" },
              },
              required: ["id", "name", "suggested_amount", "estimated_due_day", "tag", "reason"],
            },
          },
        },
        required: ["suggestions"],
      };

      const candidateModels = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
      for (const model of candidateModels) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: {
                  responseMimeType: "application/json",
                  responseSchema,
                  temperature: 0.2,
                  maxOutputTokens: 800,
                },
              }),
            }
          );

          const data = await response.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (response.ok && rawText) {
            const parsed = JSON.parse(rawText);
            if (parsed && Array.isArray(parsed.suggestions)) {
              suggestions = parsed.suggestions;
              source = "gemini";
              break;
            }
          }
        } catch {
          // Thử model tiếp theo
        }
      }
    }

    if (!suggestions) {
      suggestions = fallbackDetectRecurring(candidates);
      source = "fallback";
    }

    // Lọc lại lần cuối để chắc chắn không trùng existingNames hoặc dismissedIds
    const existingLower = new Set(existingNames.map((n) => String(n).trim().toLowerCase()));
    const dismissedLower = new Set(dismissedIds.map((d) => String(d).trim().toLowerCase()));

    const cleanSuggestions = suggestions
      .filter((s) => {
        const nameLow = String(s.name || "").trim().toLowerCase();
        const idLow = String(s.id || "").trim().toLowerCase();
        return (
          nameLow &&
          Number(s.suggested_amount) > 0 &&
          !existingLower.has(nameLow) &&
          !dismissedLower.has(idLow) &&
          !dismissedLower.has(nameLow)
        );
      })
      .slice(0, 5)
      .map((s) => ({
        id: String(s.id || `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        name: String(s.name).trim(),
        suggested_amount: Math.round(Number(s.suggested_amount)),
        estimated_due_day: Math.min(31, Math.max(1, Number(s.estimated_due_day) || 1)),
        tag: s.tag === "Mong muốn" ? "Mong muốn" : "Thiết yếu",
        reason: String(s.reason || "Phát hiện khoản chi định kỳ").slice(0, 90),
      }));

    // Lưu cache vào DB
    try {
      await pool.query(
        `INSERT INTO recurring_ai_state (user_id, suggestions_json, last_tx_count, last_scanned_at)
         VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE suggestions_json = VALUES(suggestions_json), last_tx_count = VALUES(last_tx_count), last_scanned_at = NOW()`,
        [req.userId, JSON.stringify(cleanSuggestions), Number(txCount) || 0]
      );
    } catch {}

    res.json({
      suggestions: cleanSuggestions,
      source,
      last_tx_count: Number(txCount) || 0,
      last_scanned_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Lỗi detect-ai:", err.message);
    res.status(500).json({ error: "Không thể quét gợi ý khoản cố định." });
  }
});

// POST /api/virtual-deductions/dismiss-ai — Lưu gợi ý đã bỏ qua để AI không nhắc lại
router.post("/dismiss-ai", async (req, res) => {
  try {
    const { id, name } = req.body;
    const [rows] = await pool.query(
      "SELECT suggestions_json, dismissed_json FROM recurring_ai_state WHERE user_id = ?",
      [req.userId]
    );

    let suggestions = rows[0]?.suggestions_json ? JSON.parse(rows[0].suggestions_json) : [];
    let dismissed = rows[0]?.dismissed_json ? JSON.parse(rows[0].dismissed_json) : [];

    if (id) dismissed.push(String(id));
    if (name) dismissed.push(String(name).trim().toLowerCase());
    dismissed = Array.from(new Set(dismissed));

    suggestions = suggestions.filter((s) => s.id !== id && String(s.name).trim().toLowerCase() !== String(name || "").trim().toLowerCase());

    await pool.query(
      `INSERT INTO recurring_ai_state (user_id, suggestions_json, dismissed_json)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE suggestions_json = VALUES(suggestions_json), dismissed_json = VALUES(dismissed_json)`,
      [req.userId, JSON.stringify(suggestions), JSON.stringify(dismissed)]
    );

    res.json({ suggestions, dismissed });
  } catch (err) {
    console.error("Lỗi dismiss-ai:", err.message);
    res.status(500).json({ error: "Không thể lưu trạng thái bỏ qua." });
  }
});

module.exports = router;
