const fs = require("fs");
const path = require("path");
require("dotenv").config();
const pool = require("./db");

async function insertInflationKnowledge() {
  try {
    const mdPath = path.join(__dirname, "data", "chuyen_de_lam_phat_sgk11.md");
    const content = fs.readFileSync(mdPath, "utf8");

    const docTitle = "Chuyên đề Lạm phát & Vai trò của Nhà nước trong kiểm soát lạm phát (SGK KT&PL 11)";
    const [existingDocs] = await pool.query(
      "SELECT id FROM knowledge_base WHERE title = ?",
      [docTitle]
    );

    if (existingDocs.length > 0) {
      await pool.query(
        "UPDATE knowledge_base SET content = ?, file_name = ?, is_active = 1 WHERE id = ?",
        [content, "chuyen_de_lam_phat_sgk11.md", existingDocs[0].id]
      );
      console.log(`✅ Đã cập nhật tài liệu: "${docTitle}" (ID: ${existingDocs[0].id})`);
    } else {
      const [res] = await pool.query(
        "INSERT INTO knowledge_base (type, title, content, file_name, is_active) VALUES (?, ?, ?, ?, 1)",
        ["document", docTitle, content, "chuyen_de_lam_phat_sgk11.md"]
      );
      console.log(`✅ Đã thêm mới tài liệu: "${docTitle}" (ID: ${res.insertId})`);
    }

    const faqs = [
      {
        title: "Khái niệm lạm phát, chỉ số giá tiêu dùng (CPI) và 3 mức độ lạm phát",
        content: `Câu hỏi: Lạm phát là gì? Cách đo lường bằng CPI và phân loại các mức độ lạm phát theo SGK KT&PL 11?
Trả lời:
1. Khái niệm: Lạm phát là sự tăng mức giá chung các hàng hoá, dịch vụ của nền kinh tế (thường tính bằng CPI) liên tục trong một thời gian nhất định.
2. Đo lường: Tỉ lệ lạm phát = [(CPI₁ - CPI₀) / CPI₀] × 100%.
3. Ba mức độ:
- Lạm phát vừa phải: Tăng 1 con số hằng năm (0% – dưới 10%), kinh tế ổn định, kích thích sản xuất kinh doanh.
- Lạm phát phi mã: Tăng 2 con số trở lên hằng năm (10% – 1.000%), gây bất ổn nghiêm trọng, tiền mất giá nhanh, người dân tránh giữ tiền mặt.
- Siêu lạm phát: Tăng trên 1.000%, khủng hoảng kinh tế trầm trọng.`
      },
      {
        title: "Các nguyên nhân dẫn đến lạm phát và giải pháp can thiệp của Nhà nước",
        content: `Câu hỏi: Những nguyên nhân cơ bản nào gây ra lạm phát và Nhà nước có vai trò, công cụ gì để kiểm soát?
Trả lời:
1. Ba nguyên nhân cơ bản:
- Chi phí đẩy: Giá các yếu tố đầu vào (xăng, điện, nguyên vật liệu) tăng làm đội chi phí sản xuất.
- Cầu kéo: Tổng cầu tăng đột biến trong khi tổng cung không đổi.
- Phát hành thừa tiền: Lượng tiền phát hành vượt quá mức cần thiết trong lưu thông.
2. Vai trò & công cụ kiểm soát của Nhà nước:
- Quốc hội quyết định chỉ tiêu lạm phát (CPI) hằng năm và giám sát chính sách tiền tệ.
- Chính phủ và Ngân hàng Nhà nước áp dụng chính sách thắt chặt: TĂNG LÃI SUẤT, GIẢM CUNG TIỀN, CẮT GIẢM CHI TIÊU CÔNG (tạm hoãn các dự án chưa cấp bách), hỗ trợ an sinh xã hội và bình ổn thị trường.`
      }
    ];

    for (const faq of faqs) {
      const [exist] = await pool.query(
        "SELECT id FROM knowledge_base WHERE title = ?",
        [faq.title]
      );
      if (exist.length > 0) {
        await pool.query(
          "UPDATE knowledge_base SET content = ?, is_active = 1 WHERE id = ?",
          [faq.content, exist[0].id]
        );
        console.log(`✅ Đã cập nhật FAQ: "${faq.title}"`);
      } else {
        await pool.query(
          "INSERT INTO knowledge_base (type, title, content, is_active) VALUES (?, ?, ?, 1)",
          ["faq", faq.title, faq.content]
        );
        console.log(`✅ Đã thêm mới FAQ: "${faq.title}"`);
      }
    }
  } catch (err) {
    console.error("Lỗi seed lạm phát:", err.message);
  }
}

if (require.main === module) {
  insertInflationKnowledge().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { insertInflationKnowledge };
