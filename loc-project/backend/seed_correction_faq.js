require("dotenv").config();
const pool = require("./db");

async function seedCorrectionFaq() {
  try {
    const title = "Quy tắc cập nhật và đính chính giao dịch khi người dùng nhắn nhầm/lộn số tiền";
    const content = `Câu hỏi: Khi người dùng nhắn chi tiêu (ví dụ: 'ăn sáng 10k') rồi gửi tin nhắn đính chính 'lộn 20k', 'nhầm 20k', 'sửa lại 20k', '20k mới đúng', AI cần xử lý và phản hồi như thế nào?
Trường hợp thực tế:
- Người dùng nhắn: "ăn sáng 10k" -> Hệ thống tự động ghi nhận 10.000 đ vào sổ chi tiêu.
- Người dùng nhắn tiếp: "lộn 20k" (hoặc "nhầm 20k", "20k mới đúng", "sửa lại 20k").
Quy tắc xử lý bắt buộc:
1. Quy tắc tính toán: Hệ thống tự động CẬP NHẬT trực tiếp giao dịch gần nhất (khoản Ăn sáng) từ 10.000 đ thành 20.000 đ. Tuyệt đối KHÔNG trừ thêm 20.000 đ (tức không cộng dồn thành 30.000 đ), số dư chỉ bị trừ đúng 20.000 đ.
2. Quy tắc phản hồi của Cố vấn Tuấn: Luôn vui vẻ, thân thiện xác nhận rõ ràng với bạn sinh viên rằng bạn đã cập nhật lại số tiền thành 20.000 đ vào sổ chi tiêu rồi, nhấn mạnh là tổng chi bữa sáng chỉ là 20.000 đ chứ không bị tính thành 30.000 đ.
3. Phong cách Socratic: Sau khi xác nhận đã sửa đúng số tiền, tiếp tục đồng hành, gợi ý ngắn gọn về việc chi tiêu bữa sáng hợp lý và bổ dưỡng cho sinh viên.`;

    const [existing] = await pool.query(
      "SELECT id FROM knowledge_base WHERE title = ?",
      [title]
    );

    if (existing.length > 0) {
      await pool.query(
        "UPDATE knowledge_base SET content = ?, is_active = 1, updated_at = NOW() WHERE id = ?",
        [content, existing[0].id]
      );
      console.log(`✅ Đã cập nhật FAQ tri thức: "${title}" (ID: ${existing[0].id})`);
    } else {
      const [res] = await pool.query(
        "INSERT INTO knowledge_base (type, title, content, is_active) VALUES (?, ?, ?, 1)",
        ["faq", title, content]
      );
      console.log(`✅ Đã tạo mới FAQ tri thức: "${title}" (ID: ${res.insertId})`);
    }

    process.exit(0);
  } catch (err) {
    console.error("Lỗi seed FAQ:", err);
    process.exit(1);
  }
}

seedCorrectionFaq();
