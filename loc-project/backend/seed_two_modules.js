const fs = require("fs");
const path = require("path");
require("dotenv").config();
const pool = require("./db");

async function seedTwoModules() {
  try {
    const file1Path = path.join(__dirname, "data", "module_2_lam_phat_ngan_hang_cau_hoi.md");
    const file2Path = path.join(__dirname, "data", "chuyen_de_lai_suat_toan_12.md");

    const content1 = fs.readFileSync(file1Path, "utf8");
    const content2 = fs.readFileSync(file2Path, "utf8");

    const docs = [
      {
        title: "Module 2: Lạm phát, Kiểm soát lạm phát & Ngân hàng câu hỏi KT&PL 11",
        fileName: "module_2_lam_phat_ngan_hang_cau_hoi.md",
        content: content1,
      },
      {
        title: "Toán tài chính 12: Lãi suất, Lãi đơn, Lãi kép & Định lượng lạm phát",
        fileName: "chuyen_de_lai_suat_toan_12.md",
        content: content2,
      },
    ];

    for (const doc of docs) {
      const [existing] = await pool.query(
        "SELECT id FROM knowledge_base WHERE title = ? OR file_name = ?",
        [doc.title, doc.fileName]
      );

      if (existing.length > 0) {
        await pool.query(
          "UPDATE knowledge_base SET title = ?, content = ?, file_name = ?, is_active = 1 WHERE id = ?",
          [doc.title, doc.content, doc.fileName, existing[0].id]
        );
        console.log(`✅ Đã cập nhật: "${doc.title}" (ID: ${existing[0].id})`);
      } else {
        const [res] = await pool.query(
          "INSERT INTO knowledge_base (type, title, content, file_name, is_active) VALUES ('document', ?, ?, ?, 1)",
          [doc.title, doc.content, doc.fileName]
        );
        console.log(`✅ Đã thêm mới: "${doc.title}" (ID: ${res.insertId})`);
      }
    }

    console.log("🎉 Hoàn thành nạp 2 tài liệu vào knowledge_base!");
  } catch (err) {
    console.error("❌ Lỗi nạp tài liệu:", err.message);
  }
}

if (require.main === module) {
  seedTwoModules().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { seedTwoModules };
