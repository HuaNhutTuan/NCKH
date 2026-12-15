const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const {
  getAiUserProfile,
  buildPersonalizedSystemContext,
  extractBehaviorMemoriesAI,
} = require("../services/aiUserProfile");

const router = express.Router();
router.use(requireAuth);

// GET /api/weekly-reports — Lấy danh sách tuần đã xác nhận và cache nhận xét AI của người dùng
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT week_id, acknowledged, acknowledged_at, insights_json FROM weekly_reports WHERE user_id = ? ORDER BY week_id DESC",
      [req.userId]
    );
    const reports = rows.map((r) => {
      let insights = null;
      if (r.insights_json) {
        try {
          insights = JSON.parse(r.insights_json);
        } catch (e) {
          insights = null;
        }
      }
      return {
        week_id: r.week_id,
        acknowledged: Boolean(r.acknowledged),
        acknowledged_at: r.acknowledged_at,
        insights,
      };
    });
    res.json({ reports });
  } catch (err) {
    console.error("Lỗi tải weekly_reports:", err.message);
    res.status(500).json({ error: "Không thể tải trạng thái báo cáo tuần." });
  }
});

// POST /api/weekly-reports/acknowledge — Xác nhận đã đọc báo cáo tuần ("Đã nhận")
router.post("/acknowledge", async (req, res) => {
  try {
    const { week_id } = req.body;
    if (!week_id || typeof week_id !== "string" || week_id.length > 20) {
      return res.status(400).json({ error: "week_id không hợp lệ." });
    }

    await pool.query(
      `INSERT INTO weekly_reports (user_id, week_id, acknowledged, acknowledged_at)
       VALUES (?, ?, 1, NOW())
       ON DUPLICATE KEY UPDATE acknowledged = 1, acknowledged_at = COALESCE(acknowledged_at, NOW())`,
      [req.userId, week_id]
    );

    res.json({ week_id, acknowledged: true });
  } catch (err) {
    console.error("Lỗi xác nhận weekly_report:", err.message);
    res.status(500).json({ error: "Không thể lưu trạng thái xác nhận." });
  }
});

// POST /api/weekly-reports/insights — Tạo hoặc lấy nhận xét chi tiêu thông minh qua Gemini API
router.post("/insights", async (req, res) => {
  try {
    const { week_id, summary, forceRefresh } = req.body;
    if (!week_id || !summary) {
      return res.status(400).json({ error: "Thiếu dữ liệu week_id hoặc summary." });
    }

    // 1. Kiểm tra cache trong DB (chỉ dùng cache nếu không yêu cầu làm mới & không phải tuần đang diễn ra thay đổi liên tục)
    if (!forceRefresh && !summary.isCurrentWeek) {
      try {
        const [existing] = await pool.query(
          "SELECT insights_json FROM weekly_reports WHERE user_id = ? AND week_id = ?",
          [req.userId, week_id]
        );
        if (existing.length > 0 && existing[0].insights_json) {
          const parsed = JSON.parse(existing[0].insights_json);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return res.json({ insights: parsed, source: "cache" });
          }
        }
      } catch (e) {
        // Bỏ qua lỗi đọc cache
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return res.json({ insights: null, source: "no_key" });
    }

    const fmtVND = (n) => `${Math.round(Number(n) || 0).toLocaleString("vi-VN")}đ`;

    const topCatsText = (summary.topCategories || [])
      .map((c) => `${c.label}: ${fmtVND(c.amount)} (${c.pct}%)`)
      .join(", ");

    const latteText = summary.latteFactor
      ? `Nhóm chi nhỏ lặp lại: "${summary.latteFactor.label}" (${summary.latteFactor.count} lần, tổng ${fmtVND(summary.latteFactor.totalAmount)}, chiếm ${summary.latteFactor.pctOfTotal}% tổng chi tuần)`
      : "Chưa phát hiện khoản chi nhỏ lặp lại nổi bật";

    const maxDayText = summary.maxDay
      ? `${summary.maxDay.dayLabel} (${fmtVND(summary.maxDay.amount)})`
      : "Không có";

    const prompt = `Bạn là Tuấn — trợ lý tài chính sinh viên thân thiện trong app EduFin. Hãy viết ĐÚNG 3 gạch đầu dòng nhận xét ngắn gọn, thực tế, dễ đọc lướt trong 10 giây cho báo cáo tuần (${summary.rangeLabel}):

Dữ liệu tuần:
- Tổng chi tuần: ${fmtVND(summary.totalExpense)} (so với tuần trước: ${summary.expenseChangePct !== null ? `${summary.expenseChangePct > 0 ? "+" : ""}${summary.expenseChangePct}%` : "chưa có dữ liệu tuần trước"})
- Trung bình/ngày: ${fmtVND(summary.dailyAvg)}
- Số ngày có ghi chép: ${summary.recordedDays}/7 ngày
- Tỷ lệ Thiết yếu / Mong muốn: ${summary.needsPct}% / ${summary.wantsPct}% (${fmtVND(summary.wantsExpense)} cho Mong muốn)
- Ngày chi cao nhất: ${maxDayText}
- Top danh mục: ${topCatsText || "Chưa có"}
- Khoản chi rò rỉ (Latte Factor): ${latteText}
- Ngân sách / số dư khả dụng tháng: Còn ${fmtVND(summary.remainingBudget)} cho ${summary.daysRemainingInCycle} ngày tới (hạn mức an toàn ~${fmtVND(summary.dailySafeLimit)}/ngày)

Yêu cầu bắt buộc:
1. Trả về ĐÚNG một mảng JSON gồm 3 chuỗi string (ví dụ: ["...", "...", "..."]), không thêm markdown \`\`\`json hay text thừa.
2. Gạch 1: Chỉ ra "khoản chi rò rỉ" (Latte Factor) cụ thể bằng số tiền & số lần nếu có, hoặc nhắc nhẹ khoản chi nhỏ đáng chú ý.
3. Gạch 2: Cảnh báo hoặc đánh giá tốc độ tiêu tiền so với ngân sách còn lại trong chu kỳ tháng (nhắc khéo nguy cơ hụt tiền cuối tháng nếu tiêu nhanh).
4. Gạch 3: Đưa ra 1 gợi ý điều chỉnh cụ thể, khả thi cho tuần mới (ví dụ giới hạn khoản Mong muốn hoặc cắt giảm ngày vung tay).
5. Giọng văn tự nhiên, gần gũi như người bạn đồng hành với sinh viên Việt Nam, mỗi gạch tối đa 28 từ.`;

    const { profile: aiUserProfile } = await getAiUserProfile(req.userId).catch(() => ({ profile: null }));
    const personalizedSysContext = aiUserProfile
      ? buildPersonalizedSystemContext(aiUserProfile)
      : "";

    const candidateModels = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
    let insights = null;

    for (const model of candidateModels) {
      try {
        const reqPayload = {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 450,
            temperature: 0.65,
          },
        };
        if (personalizedSysContext) {
          reqPayload.systemInstruction = { parts: [{ text: personalizedSysContext }] };
        }
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reqPayload),
          }
        );

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (response.ok && rawText) {
          const cleaned = rawText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();
          const match = cleaned.match(/\[[\s\S]*\]/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (Array.isArray(parsed) && parsed.length > 0) {
              insights = parsed.slice(0, 3).map((item) => String(item).trim()).filter(Boolean);
              break;
            }
          }
        }
      } catch (e) {
        // Thử model tiếp theo
      }
    }

    if (insights && insights.length > 0) {
      // Lưu cache vào DB
      try {
        await pool.query(
          `INSERT INTO weekly_reports (user_id, week_id, acknowledged, insights_json)
           VALUES (?, ?, 0, ?)
           ON DUPLICATE KEY UPDATE insights_json = VALUES(insights_json)`,
          [req.userId, week_id, JSON.stringify(insights)]
        );
      } catch (e) {
        // Không chặn response nếu lỗi lưu cache
      }
      // Kích hoạt BehaviorMemoryExtractorAI tối đa 1 lần/tuần (bất đồng bộ, không chặn response)
      extractBehaviorMemoriesAI(req.userId, { summaryText: insights.join(" ") }).catch(() => {});
      return res.json({ insights, source: "gemini" });
    }

    return res.json({ insights: null, source: "fallback" });
  } catch (err) {
    console.error("Lỗi tạo weekly insights:", err.message);
    res.json({ insights: null, source: "error" });
  }
});

module.exports = router;
