import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  GraduationCap, Sparkles, CheckCircle2, XCircle,
  HelpCircle, Target, Zap, Puzzle, ChevronRight,
  ArrowRight, RotateCcw, Award, Check, X,
  BookOpen, Info, MessageCircle, AlertCircle, Share2,
  Flame, Star, Trophy, Heart, ArrowUpRight, Lightbulb,
  CheckCheck, Send, Compass
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// NGÂN HÀNG DỮ LIỆU CHUYÊN ĐỀ CHUẨN HÓA (LÃI SUẤT, LẠM PHÁT, TÍN DỤNG)
// ─────────────────────────────────────────────────────────────────────────────
const ROADMAP_MODULES = [
  {
    id: "module_interest",
    index: "1",
    title: "LÃI SUẤT & TRẢ GÓP",
    badgeLabel: "LÃI SUẤT",
    shortTag: "Toán Tài Chính & Trả Góp",
    iconSymbol: "🪙",
    color: "#EA580C", // Nâu cam caramel
    colorGradient: "linear-gradient(135deg, #EA580C 0%, #C2410C 100%)",
    lightBg: "#FFF7ED",
    border: "#FDBA74",
    accent: "#EA580C",
    desc: "Bản chất lãi suất, lãi đơn vs lãi kép, phương pháp tính trả góp và cách hóa giải bẫy nợ thẻ tín dụng",
    totalSteps: 4,
    nodes: [
      {
        id: "node_int_1",
        stepNumber: "01",
        type: "theory",
        icon: "grad",
        title: "Bản chất Lãi suất & Lãi kép",
        subtitle: "Lãi đơn, lãi kép và sức mạnh thời gian",
        xp: 25,
        duration: "3 phút",
        content: [
          {
            heading: "1. Khái niệm Lãi suất & Lãi suất tháng",
            text: "Lãi suất là tỷ lệ phần trăm tiền lãi mà người vay phải trả cho người cho vay trên số tiền gốc trong một khoảng thời gian nhất định (thường tính theo năm).\n\n📌 Công thức đổi lãi suất: Lãi suất tháng = Lãi suất năm / 12."
          },
          {
            heading: "2. Phân biệt Lãi đơn vs Lãi kép",
            text: "• Lãi đơn: Tiền lãi chỉ tính dựa trên số tiền gốc ban đầu trong suốt các kỳ hạn.\n• Lãi kép: Tiền lãi của kỳ này được cộng dồn vào gốc để tính lãi cho kỳ tiếp theo ('lãi mẹ đẻ lãi con'). Nhờ lãi kép, khoản tiền tích lũy tăng trưởng theo hàm số mũ theo thời gian."
          },
          {
            heading: "3. Bài học thực tiễn cho sinh viên",
            text: "Tiết kiệm đều đặn từ sớm (dù chỉ 200.000 đ – 500.000 đ mỗi tháng) sẽ tận dụng tối đa đòn bẩy lãi kép. Ngược lại, nếu nợ lãi kép (thẻ tín dụng, app vay), số tiền nợ sẽ phình to chóng mặt nếu không tất toán kịp thời."
          }
        ]
      },
      {
        id: "node_int_2",
        stepNumber: "02",
        type: "theory",
        icon: "puzzle",
        title: "Phương pháp Tính Cho Vay Trả Góp",
        subtitle: "Dư nợ gốc ban đầu vs Dư nợ giảm dần",
        xp: 30,
        duration: "4 phút",
        content: [
          {
            heading: "1. Phương pháp Dư nợ gốc ban đầu (Gốc chia đều, lãi cố định)",
            text: "• Tiền gốc mỗi tháng = Số tiền vay gốc / Số tháng vay\n• Tiền lãi mỗi tháng = Tiền gốc × Lãi suất tháng (Cố định bằng nhau)\n• Số tiền trả hằng tháng = Tiền gốc + Tiền lãi.\n👉 Đặc điểm: Dễ tính toán, tiền trả cố định nhưng tổng tiền lãi thực tế phải trả cao hơn."
          },
          {
            heading: "2. Phương pháp Dư nợ giảm dần (Tiền lãi giảm dần theo thời gian)",
            text: "• Tiền gốc mỗi tháng = Số tiền vay gốc / Số tháng vay\n• Dư nợ còn lại đầu tháng k = Tiền gốc ban đầu - Tổng gốc đã trả các tháng trước\n• Tiền lãi tháng k = Dư nợ còn lại đầu tháng k × Lãi suất tháng.\n👉 Đặc điểm: Tiền lãi giảm dần theo từng tháng, tổng tiền lãi thực tế thấp hơn nhiều so với phương pháp gốc ban đầu."
          },
          {
            heading: "3. Cảnh báo bẫy 'Trả góp 0% lãi suất'",
            text: "Nhiều gói trả góp '0%' vẫn thu 'Phí dịch vụ chuyển đổi kỳ hạn' (2-5%) và 'Phí bảo hiểm khoản vay' bắt buộc, khiến tổng chi phí thực tế không hề bằng 0."
          }
        ]
      },
      {
        id: "node_int_3",
        stepNumber: "03",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Trắc nghiệm 4 lựa chọn & Đúng - Sai",
        subtitle: "Rèn luyện phản xạ tính toán và nhận diện bẫy lãi suất",
        xp: 40,
        duration: "5 phút",
        mcqQuestions: [
          {
            id: "mcq_i_1",
            question: "Bạn gửi tiết kiệm 2.000.000 đ vào ngân hàng với lãi suất 6%/năm. Nếu không rút cả gốc lẫn lãi trong 2 năm liên tiếp, tổng số tiền bạn nhận được sẽ:",
            options: [
              { id: "A", text: "Đúng 2.120.000 đ" },
              { id: "B", text: "Nhiều hơn 2.240.000 đ (2.247.200 đ nhờ lãi kép)", isCorrect: true },
              { id: "C", text: "Đúng 2.240.000 đ" },
              { id: "D", text: "Ít hơn 2.120.000 đ" }
            ],
            explanation: "Chính xác! Nhờ hiệu ứng Lãi kép: Năm 1 bạn có 2.000.000 × 1.06 = 2.120.000 đ. Năm 2 tiền lãi tính trên 2.120.000 đ: 2.120.000 × 1.06 = 2.247.200 đ, nhiều hơn lãi đơn (2.240.000 đ)."
          },
          {
            id: "mcq_i_2",
            question: "Khi sinh viên mua điện thoại với quảng cáo 'Trả góp 0% lãi suất', khoản chi phí ẩn nào sau đây thường làm đội giá sản phẩm?",
            options: [
              { id: "A", text: "Phí bảo hiểm khoản vay & phí dịch vụ chuyển đổi kỳ hạn", isCorrect: true },
              { id: "B", text: "Hoàn toàn không mất thêm bất kỳ chi phí nào" },
              { id: "C", text: "Được cửa hàng tặng thêm tiền mặt hàng tháng" },
              { id: "D", text: "Chỉ mất 5.000 đ tiền vé gửi xe" }
            ],
            explanation: "Đúng! Lãi suất 0% nhưng phí chuyển đổi (từ 2-5%) và phí bảo hiểm khoản vay bắt buộc (vài trăm ngàn đến tiền triệu) sẽ khiến tổng số tiền thực trả cao hơn giá niêm yết."
          },
          {
            id: "mcq_i_3",
            question: "Vay mua laptop 24.000.000 đ trả góp trong 12 tháng theo dư nợ gốc ban đầu, lãi suất 1%/tháng. Tiền lãi cố định phải trả mỗi tháng là:",
            options: [
              { id: "A", text: "240.000 đ", isCorrect: true },
              { id: "B", text: "200.000 đ" },
              { id: "C", text: "120.000 đ" },
              { id: "D", text: "2.400.000 đ" }
            ],
            explanation: "Chính xác! Tiền lãi tháng = Gốc ban đầu × Lãi suất tháng = 24.000.000 × 1% = 240.000 đ/tháng."
          },
          {
            id: "mcq_i_4",
            question: "So với phương pháp tính lãi theo dư nợ gốc ban đầu, phương pháp tính theo dư nợ giảm dần có ưu điểm gì?",
            options: [
              { id: "A", text: "Tổng số tiền lãi thực tế phải trả trong toàn bộ khoản vay thấp hơn", isCorrect: true },
              { id: "B", text: "Tiền lãi mỗi tháng cố định bằng nhau không thay đổi" },
              { id: "C", text: "Người vay không cần trả nợ gốc" },
              { id: "D", text: "Tiền lãi các tháng sau ngày càng tăng lên" }
            ],
            explanation: "Đúng! Vì tiền lãi chỉ tính trên phần nợ gốc thực tế còn lại sau khi đã trừ đi các phần gốc đã trả, nên tổng tiền lãi thực trả thấp hơn đáng kể."
          }
        ],
        tfQuestions: [
          {
            id: "tf_i_1",
            statement: "Nếu người dùng thẻ tín dụng chỉ thanh toán 'Số tiền thanh toán tối thiểu' (5%) mỗi tháng thì ngân hàng sẽ hoàn toàn miễn lãi cho số dư nợ còn lại.",
            answer: false,
            explanation: "Không tán thành (Sai). Nếu chỉ trả số tiền tối thiểu, ngân hàng sẽ áp dụng mức lãi suất rất cao (20% – 35%/năm) tính dồn trên TOÀN BỘ dư nợ ban đầu từ ngày quẹt thẻ."
          },
          {
            id: "tf_i_2",
            statement: "Trong phương pháp trả góp theo dư nợ giảm dần, số tiền khách hàng phải trả ở tháng thứ nhất là cao nhất và sẽ giảm dần ở các tháng tiếp theo.",
            answer: true,
            explanation: "Tán thành (Đúng). Ở tháng đầu tiên, dư nợ gốc còn nguyên nên tiền lãi cao nhất. Các tháng sau dư nợ gốc giảm dần kéo theo tiền lãi giảm dần."
          },
          {
            id: "tf_i_3",
            statement: "Lãi suất trả góp phẳng 1%/tháng trên dư nợ gốc ban đầu thực chất tương đương với mức lãi suất thực tế hàng năm khoảng 18% – 22%/năm.",
            answer: true,
            explanation: "Tán thành (Đúng). Do người vay trả dần nợ gốc nhưng vẫn bị tính lãi trên 100% gốc ban đầu, nên lãi suất thực tế trên dư nợ thực giảm gần gấp đôi lãi suất danh nghĩa."
          },
          {
            id: "tf_i_4",
            statement: "Thẻ tín dụng (Credit Card) là tiền có sẵn của cá nhân người dùng trong tài khoản ngân hàng.",
            answer: false,
            explanation: "Không tán thành (Sai). Thẻ tín dụng là hạn mức tiền vay trước của ngân hàng ('Chi tiêu trước, trả tiền sau'). Thẻ ghi nợ (Debit Card) mới là tiền có sẵn trong tài khoản cá nhân."
          }
        ]
      },
      {
        id: "node_int_4",
        stepNumber: "04",
        type: "scenario",
        icon: "target",
        title: "Tình huống: Vay Trả Góp & Quẹt Thẻ Thông Minh",
        subtitle: "Xử lý tình huống tiêu dùng thông minh và phòng ngừa rủi ro",
        xp: 50,
        duration: "5 phút",
        scenarios: [
          {
            id: "sc_i_1",
            tag: "Mua hàng trả góp",
            title: "Tình huống 1: Mua xe máy trả góp qua công ty tài chính",
            prompt: "Chị Y muốn mua một chiếc xe máy 40 triệu theo hình thức trả góp. Sau khi chọn xe, chị thương lượng trả trước 40% (16 triệu), số tiền còn lại 60% (24 triệu) được làm thủ tục vay trả góp qua công ty tài chính liên kết trong 12 tháng. Em hãy nhận diện tên hình thức tín dụng này và chỉ ra nguồn trả nợ?",
            quickChips: ["Tín dụng tiêu dùng", "Công ty tài chính", "Thu nhập hàng tháng"],
            guide: "• Tên hình thức: Cho vay trả góp của công ty tài chính (thuộc nhóm Tín dụng tiêu dùng).\n• Nguồn trả nợ: Thu nhập hằng tháng/tiền lương của chị Y.\n• Lưu ý: Chị Y cần kiểm tra kỹ lãi suất thực tế và các khoản phí bảo hiểm khoản vay kèm theo trước khi ký hợp đồng."
          },
          {
            id: "sc_i_2",
            tag: "Thẻ tín dụng",
            title: "Tình huống 2: Tận dụng kỳ miễn lãi 45 ngày của Thẻ tín dụng",
            prompt: "Anh A dùng thẻ tín dụng mua laptop 15 triệu tại siêu thị điện máy và được ngân hàng cho hưởng chu kỳ miễn lãi 45 ngày. Để được hưởng trọn vẹn mức lãi suất 0% thực sự và không bị phạt tiền, anh A bắt buộc phải thực hiện nghĩa vụ gì?",
            quickChips: ["Thanh toán 100% dư nợ", "Trước ngày đến hạn", "Tránh lãi suất 30%"],
            guide: "• Nghĩa vụ bắt buộc: Anh A phải hoàn trả đầy đủ 100% số tiền 15 triệu đồng cho ngân hàng trước ngày đến hạn thanh toán (Due Date) theo thông báo sao kê.\n• Hậu quả nếu chậm: Sẽ bị tính phí phạt trễ hạn và chịu lãi suất cao (25-35%/năm) tính từ ngày mua máy."
          },
          {
            id: "sc_i_3",
            tag: "Cảnh báo lừa đảo",
            title: "Tình huống 3: Nhận diện bẫy vay tiền qua app online",
            prompt: "Một sinh viên thấy quảng cáo vay tiền qua app với slogan: 'Chỉ mất 3.000 đ tiền lãi mỗi ngày cho khoản vay 1.000.000 đ, thủ tục chỉ cần CCCD'. Theo em sinh viên có nên vay không và lãi suất thực tế năm là bao nhiêu?",
            quickChips: ["Không nên vay", "Lãi suất > 100%/năm", "Tín dụng đen trá hình"],
            guide: "• Tính toán: 3.000 đ/ngày trên 1.000.000 đ tương đương 0.3%/ngày = 9%/tháng = 109.5%/năm!\n• Nhận định: Tuyệt đối KHÔNG NÊN VAY. Đây là hình thức tín dụng đen trá hình với lãi suất cắt cổ vượt xa quy định của pháp luật (tối đa 20%/năm theo Bộ luật Dân sự)."
          }
        ]
      }
    ]
  },
  {
    id: "module_inflation",
    index: "2",
    title: "LẠM PHÁT & CPI",
    badgeLabel: "LẠM PHÁT",
    shortTag: "Trọng Tâm SGK KT&PL 11",
    iconSymbol: "📈",
    color: "#F59E0B", // Vàng cam Canva
    colorGradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
    lightBg: "#FEF3C7",
    border: "#FCD34D",
    accent: "#F59E0B",
    desc: "Khái niệm CPI, 3 loại hình lạm phát, nguyên nhân, hậu quả và vai trò điều hành của Nhà nước",
    totalSteps: 4,
    nodes: [
      {
        id: "node_inf_1",
        stepNumber: "01",
        type: "theory",
        icon: "grad",
        title: "Khái niệm Lạm phát & 3 Mức độ",
        subtitle: "Đo lường bằng CPI và phân loại theo tốc độ tăng giá",
        xp: 25,
        duration: "3 phút",
        content: [
          {
            heading: "1. Khái niệm Lạm phát & Chỉ số CPI",
            text: "• Lạm phát: Là sự tăng mức giá chung các hàng hoá, dịch vụ của nền kinh tế (thường tính bằng chỉ số giá tiêu dùng CPI) một cách liên tục trong một thời gian nhất định.\n\n• Chỉ số giá tiêu dùng (CPI): Đo giá cả một số lượng lớn hàng hoá, dịch vụ thiết yếu (lương thực, thực phẩm, y tế, giáo dục, nhà ở, năng lượng,...) đối với mức tiêu dùng trung bình trong thời gian nhất định."
          },
          {
            heading: "2. Công thức tính tỉ lệ lạm phát",
            text: "📌 Tỉ lệ lạm phát = [(CPI₁ - CPI₀) / CPI₀] × 100%\n\n(Trong đó: CPI₁ là chỉ số giá tiêu dùng thời điểm hiện tại; CPI₀ là chỉ số giá tiêu dùng ở thời điểm so sánh)."
          },
          {
            heading: "3. Ba mức độ lạm phát cơ bản",
            text: "• Lạm phát vừa phải: Mức tăng giá ở một con số hằng năm (0% – dưới 10%). Giá cả thay đổi chậm, kinh tế ổn định, kích thích sản xuất kinh doanh.\n\n• Lạm phát phi mã: Tăng giá ở hai con số trở lên hằng năm (10% – 1.000%), gây bất ổn nghiêm trọng, đồng tiền mất giá nhanh, lãi suất thực giảm, người dân tránh giữ tiền mặt.\n\n• Siêu lạm phát: Tốc độ tăng giá trên 1.000%, nền kinh tế rơi vào khủng hoảng trầm trọng."
          }
        ]
      },
      {
        id: "node_inf_2",
        stepNumber: "02",
        type: "theory",
        icon: "puzzle",
        title: "Nguyên nhân, Hậu quả & Nhà nước",
        subtitle: "Chi phí đẩy, cầu kéo, thừa tiền và chính sách kiềm chế",
        xp: 30,
        duration: "4 phút",
        content: [
          {
            heading: "1. Ba nguyên nhân cơ bản dẫn đến lạm phát",
            text: "• Lạm phát do chi phí đẩy: Giá các yếu tố đầu vào sản xuất (xăng, dầu, điện, nguyên liệu,...) tăng cao làm chi phí sản xuất tăng, đẩy giá bán nhiều mặt hàng tăng vọt.\n\n• Lạm phát do cầu kéo: Có yếu tố thúc đẩy tổng cầu tăng mạnh trong khi tổng cung không đổi làm mức giá chung leo thang.\n\n• Phát hành thừa tiền: Lượng tiền phát hành vượt quá mức cần thiết, người giữ tiền sẵn sàng trả nhiều tiền hơn cho một đơn vị hàng hoá."
          },
          {
            heading: "2. Hậu quả của lạm phát",
            text: "• Đối với sản xuất: Chi phí đầu vào tăng làm giảm quy mô đầu tư, thu hẹp sản xuất, nguy cơ suy thoái và tăng thất nghiệp. Kích thích tâm lý đầu cơ, găm hàng tích trữ, tạo khan hiếm ảo.\n\n• Đối với đời sống: Chi phí sinh hoạt đắt đỏ, mức sống giảm, tiền tiết kiệm mất giá.\n\n• Tích cực: Ở mức lạm phát vừa phải (dưới 10%), lạm phát kích thích tiêu dùng và thúc đẩy sản xuất."
          },
          {
            heading: "3. Vai trò của Nhà nước trong kiểm soát lạm phát",
            text: "• Quốc hội quyết định chỉ tiêu lạm phát (CPI) hằng năm và giám sát chính sách tiền tệ.\n\n• Chính phủ & Ngân hàng Nhà nước áp dụng chính sách thắt chặt: Tăng lãi suất, giảm mức cung tiền, cắt giảm chi tiêu công (tạm dừng dự án chưa cấp thiết).\n\n• Thực hiện chính sách an sinh, hỗ trợ người khó khăn và tăng cường quản lý thị trường ngăn chặn găm hàng trục lợi."
          }
        ]
      },
      {
        id: "node_inf_3",
        stepNumber: "03",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Ngân hàng Bài tập SGK KT&PL 11",
        subtitle: "Hình thức 1: Trắc nghiệm 4 lựa chọn & Hình thức 2: Đúng - Sai",
        xp: 40,
        duration: "5 phút",
        mcqQuestions: [
          {
            id: "mcq_inf_a",
            question: "Lạm phát là hiện tượng:",
            options: [
              { id: "A", text: "Mức giá một mặt hàng tăng cao." },
              { id: "B", text: "Mức giá chung của nền kinh tế tăng cao, liên tục.", isCorrect: true },
              { id: "C", text: "Mức giá một số mặt hàng tăng cao trong thời gian ngắn." },
              { id: "D", text: "Mức giá xăng dầu tăng cao, liên tục." }
            ],
            explanation: "Chính xác (tr. 69 SGK)! Lạm phát là sự tăng mức giá CHUNG các hàng hoá, dịch vụ của nền kinh tế một cách liên tục trong một thời gian nhất định, chứ không phải chỉ riêng một vài mặt hàng cục bộ."
          },
          {
            id: "mcq_inf_b",
            question: "Nguyên nhân gây ra lạm phát do: (Lưu ý: liên quan đến chi tiêu Chính phủ)",
            options: [
              { id: "A", text: "Các ngân hàng tăng lãi suất huy động vốn." },
              { id: "B", text: "Chính phủ tăng chi tiêu.", isCorrect: true },
              { id: "C", text: "Tỉ lệ thất nghiệp tăng." },
              { id: "D", text: "Giá thịt lợn tăng." }
            ],
            explanation: "Chính xác (tr. 69 SGK)! Khi Chính phủ tăng chi tiêu công quá mức sẽ kích thích tổng cầu tăng mạnh, nếu tổng cung không đổi sẽ gây ra lạm phát do cầu kéo."
          },
          {
            id: "mcq_inf_c",
            question: "Điều gì xảy ra khi lạm phát tăng cao?",
            options: [
              { id: "A", text: "Hộ gia đình cần ít tiền hơn để giao dịch." },
              { id: "B", text: "Doanh nghiệp trả lương thấp hơn." },
              { id: "C", text: "Mức giá chung tăng và duy trì mặt bằng giá mới.", isCorrect: true },
              { id: "D", text: "Giá trị đồng tiền giảm." }
            ],
            explanation: "Chính xác (tr. 69 SGK)! Khi lạm phát tăng cao, mức giá chung của thị trường tăng vọt và thiết lập một mặt bằng giá mới cao hơn nhiều so với trước."
          },
          {
            id: "mcq_inf_d",
            question: "Lạm phát có thể tăng do:",
            options: [
              { id: "A", text: "Mức thuế tăng." },
              { id: "B", text: "Dân số gia tăng." },
              { id: "C", text: "Giá các nguyên liệu sản xuất tăng.", isCorrect: true },
              { id: "D", text: "Chính phủ thắt chặt chi tiêu." }
            ],
            explanation: "Chính xác (tr. 69 SGK)! Khi giá các nguyên liệu đầu vào tăng (lạm phát do chi phí đẩy), các doanh nghiệp buộc phải tăng giá bán thành phẩm ra thị trường."
          }
        ],
        tfQuestions: [
          {
            id: "tf_inf_a",
            statement: "Lạm phát là hiện tượng kinh tế không diễn ra thường xuyên.",
            answer: false,
            explanation: "Không tán thành (Sai, tr. 69 SGK). Lạm phát là hiện tượng kinh tế diễn ra thường xuyên đối với mọi nền kinh tế thị trường, do có nhiều nhân tố đan xen dẫn đến lạm phát."
          },
          {
            id: "tf_inf_b",
            statement: "Mỗi khi có lạm phát, Chính phủ đều giảm mức cung tiền để kiềm chế lạm phát.",
            answer: true,
            explanation: "Tán thành (Đúng, tr. 69 SGK). Khi lạm phát tăng cao, Chính phủ giảm mức cung tiền làm lượng tiền lưu thông giảm, lãi suất huy động tăng, lượng cầu mua sắm giảm giúp giá cả hạ nhiệt."
          },
          {
            id: "tf_inf_c",
            statement: "Ngân hàng luôn giảm lãi suất tiền gửi mỗi khi lạm phát tăng cao.",
            answer: false,
            explanation: "Không tán thành (Sai, tr. 69 SGK). Khi lạm phát tăng cao làm nội tệ mất giá, ngân hàng phải TĂNG lãi suất tiền gửi để hút tiền về; nếu giảm lãi suất thì lượng tiền gửi giảm, nhu cầu mua sắm tăng làm lạm phát càng bùng nổ."
          },
          {
            id: "tf_inf_d",
            statement: "Lạm phát chỉ tồn tại ở các nước có nền kinh tế chưa phát triển.",
            answer: false,
            explanation: "Không tán thành (Sai, tr. 69 SGK). Lạm phát là hiện tượng phổ biến đối với mọi quốc gia vận hành theo cơ chế thị trường, kể cả các cường quốc phát triển hàng đầu thế giới."
          }
        ]
      },
      {
        id: "node_inf_4",
        stepNumber: "04",
        type: "scenario",
        icon: "target",
        title: "Tình huống: Hình thức 3 - Nhận xét Thực tiễn",
        subtitle: "Nhận xét việc làm các chủ thể và tác động chính sách kinh tế",
        xp: 50,
        duration: "5 phút",
        scenarios: [
          {
            id: "sc_inf_1",
            tag: "Đầu tư công",
            title: "Nhóm 1: Nhận xét dự án đầu tư công của Tỉnh B",
            prompt: "Khi tình hình lạm phát trong nền kinh tế đang tăng cao, Tỉnh B quyết định bắt đầu triển khai thực hiện dự án xây dựng sân golf. Em hãy nhận xét việc làm này?",
            quickChips: ["Không phù hợp", "Cần cắt giảm chi tiêu công", "Kiềm chế tổng cầu"],
            guide: "• Nhận xét (tr. 70 SGK): KHÔNG PHÙ HỢP.\n• Lý giải: Khi lạm phát tăng cao, Nhà nước và các địa phương cần thực hiện chính sách tài khóa thắt chặt, cắt giảm chi tiêu công và tạm dừng các dự án đầu tư chưa thực sự cấp bách nhằm kiềm chế tổng cầu."
          },
          {
            id: "sc_inf_2",
            tag: "Doanh nghiệp",
            title: "Nhóm 2: Nhận xét chính sách lương của Doanh nghiệp X",
            prompt: "Trong bối cảnh lạm phát tăng cao làm chi phí sinh hoạt đắt đỏ, Doanh nghiệp X xem xét tăng lương cho cán bộ công nhân viên. Em hãy nhận xét việc làm này?",
            quickChips: ["Hợp lý", "Trách nhiệm xã hội", "Hỗ trợ người lao động"],
            guide: "• Nhận xét (tr. 70 SGK): HỢP LÝ.\n• Lý giải: Khi lạm phát cao làm đồng tiền mất giá và mức sống sụt giảm, việc tăng lương thể hiện trách nhiệm xã hội, giúp người lao động vượt qua khó khăn và duy trì năng suất làm việc."
          },
          {
            id: "sc_inf_3",
            tag: "Thị trường",
            title: "Nhóm 3: Nhận diện hành vi của cửa hàng bán xăng dầu",
            prompt: "Khi có thông tin giá xăng sắp tăng do lạm phát, một số cửa hàng kinh doanh xăng dầu bán cầm chừng hoặc treo biển 'hết xăng' chờ tăng giá. Em hãy nhận xét việc làm này?",
            quickChips: ["Đầu cơ trục lợi", "Vi phạm pháp luật", "Gây khan hiếm ảo"],
            guide: "• Nhận xét (tr. 70 SGK): Đây là hành vi ĐẦU CƠ TRỤC LỢI, vi phạm pháp luật.\n• Lý giải: Hành vi găm hàng gây ra sự khan hiếm ảo, làm rối loạn cung - cầu trên thị trường và tiếp tục đẩy áp lực lạm phát lên cao."
          },
          {
            id: "sc_inf_4",
            tag: "Tài chính cá nhân",
            title: "Nhóm 4: Lựa chọn tài chính của cá nhân (Chị M bán vàng gửi tiết kiệm)",
            prompt: "Khi lạm phát trong nền kinh tế đang tăng rất cao, chị M quyết định bán toàn bộ số vàng tích lũy để lấy tiền gửi tiết kiệm ngân hàng. Việc làm này có phù hợp không?",
            quickChips: ["Không phù hợp", "Tiền mất giá", "Vàng là tài sản trú ẩn"],
            guide: "• Nhận xét (tr. 70 SGK): KHÔNG PHÙ HỢP.\n• Lý giải: Khi lạm phát cao, đồng tiền mất giá nhanh chóng, lãi suất thực tế có thể âm (Lãi suất gửi < Tỷ lệ lạm phát). Vàng là tài sản trú ẩn an toàn, bán vàng lấy tiền gửi tiết kiệm sẽ làm sụt giảm giá trị tài sản thực của chị M."
          },
          {
            id: "sc_inf_5",
            tag: "Cung - Cầu",
            title: "Nhóm 5: Hoạt động xuất khẩu và giá xăng dầu tăng",
            prompt: "Em hãy cho biết vì sao hoạt động xuất khẩu tăng mạnh hoặc giá xăng dầu thế giới tăng cao lại có thể gây ra lạm phát trong nước?",
            quickChips: ["Lạm phát cầu kéo", "Lạm phát chi phí đẩy", "Mất cân đối cung cầu"],
            guide: "• Xuất khẩu tăng mạnh: Làm tăng mạnh nhu cầu hàng hoá trên thị trường, nếu tổng cung không đáp ứng kịp sẽ gây mất cân đối cung – cầu, đẩy giá cả tăng (lạm phát cầu kéo).\n• Giá xăng tăng cao: Xăng là yếu tố đầu vào thiết yếu của sản xuất và vận chuyển, làm tăng chi phí toàn diện (lạm phát chi phí đẩy)."
          }
        ]
      }
    ]
  },
  {
    id: "module_credit",
    index: "3",
    title: "TÍN DỤNG & THẺ VAY",
    badgeLabel: "TÍN DỤNG",
    shortTag: "Bài 9 SGK KT&PL 10",
    iconSymbol: "💳",
    color: "#E11D48", // Đỏ san hô / Ruby
    colorGradient: "linear-gradient(135deg, #E11D48 0%, #BE123C 100%)",
    lightBg: "#FFE4E6",
    border: "#FDA4AF",
    accent: "#E11D48",
    desc: "4 hình thức tín dụng: Ngân hàng, Thương mại, Tiêu dùng và Tín dụng Nhà nước (SGK KT&PL 10)",
    totalSteps: 4,
    nodes: [
      {
        id: "node_cr_1",
        stepNumber: "01",
        type: "theory",
        icon: "grad",
        title: "4 Hình thức Tín dụng phổ biến",
        subtitle: "Tín dụng ngân hàng, thương mại, tiêu dùng và nhà nước",
        xp: 25,
        duration: "3 phút",
        content: [
          {
            heading: "1. Tín dụng ngân hàng",
            text: "Ngân hàng cho khách hàng sử dụng tiền vốn trong thời hạn nhất định trên cơ sở lòng tin và nghĩa vụ hoàn trả cả gốc lẫn lãi khi đến hạn (gồm cho vay tín chấp, thế chấp và trả góp)."
          },
          {
            heading: "2. Tín dụng thương mại",
            text: "Quan hệ giữa các doanh nghiệp với nhau dưới hình thức mua bán chịu, trả chậm hàng hóa. Đối tượng cho vay ban đầu là HÀNG HÓA; khi hoàn trả trả bằng TIỀN TỆ."
          },
          {
            heading: "3. Tín dụng tiêu dùng & Tín dụng nhà nước",
            text: "• Tín dụng tiêu dùng: Cho cá nhân vay mua sắm sinh hoạt (công ty tài chính, thẻ tín dụng). Lãi suất thường khá cao.\n• Tín dụng nhà nước: Nhà nước đi vay qua phát hành Trái phiếu chính phủ; hoặc Nhà nước cho vay ưu đãi phi lợi nhuận qua Ngân hàng Chính sách xã hội cho sinh viên khó khăn."
          }
        ]
      },
      {
        id: "node_cr_2",
        stepNumber: "02",
        type: "theory",
        icon: "puzzle",
        title: "Vai trò Tín dụng & Điểm Tín dụng (CIC)",
        subtitle: "Trách nhiệm người vay, lịch sử tín dụng và bẫy nợ xấu",
        xp: 30,
        duration: "4 phút",
        content: [
          {
            heading: "1. Vai trò của tín dụng đối với nền kinh tế",
            text: "• Đối với sản xuất: Là đòn bẩy tài chính quan trọng, cung cấp vốn kịp thời giúp doanh nghiệp mở rộng quy mô, ứng dụng công nghệ và duy trì chu kỳ sản xuất liên tục.\n• Đối với đời sống: Giúp cá nhân trang trải các nhu cầu cấp thiết (học tập, mua nhà, phương tiện) trước khi tích lũy đủ tiền mặt."
          },
          {
            heading: "2. Nghĩa vụ người vay & Hệ thống xếp hạng CIC",
            text: "• Người vay phải sử dụng vốn đúng mục đích cam kết và có trách nhiệm hoàn trả đầy đủ gốc lẫn lãi đúng kỳ hạn.\n• Trung tâm Thông tin Tín dụng Quốc gia (CIC) ghi nhận toàn bộ lịch sử thanh toán nợ. Nếu trả chậm hoặc bùng nợ, bạn sẽ bị xếp vào nhóm nợ xấu (Nhóm 3, 4, 5) và bị từ chối vay vốn tại mọi ngân hàng trong 3–5 năm."
          },
          {
            heading: "3. Nhận diện bẫy tín dụng đen & lừa đảo vay online",
            text: "• Tuyệt đối không vay tiền qua app không rõ nguồn gốc, app yêu cầu cấp quyền truy cập danh bạ điện thoại hoặc thế chấp tài khoản iCloud.\n• Cảnh giác với chiêu trò 'phí làm hồ sơ', 'phí giải ngân trước'. Ngân hàng và tổ chức tài chính chính thống KHÔNG BAO GIỜ thu phí giải ngân trước."
          }
        ]
      },
      {
        id: "node_cr_3",
        stepNumber: "03",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Phân biệt các hình thức tín dụng",
        subtitle: "Hình thức 1: Trắc nghiệm 4 lựa chọn & Hình thức 2: Đúng - Sai",
        xp: 40,
        duration: "5 phút",
        mcqQuestions: [
          {
            id: "mcq_cr_1",
            question: "Quan hệ tín dụng giữa các doanh nghiệp dưới hình thức mua bán chịu hàng hóa được gọi là:",
            options: [
              { id: "A", text: "Tín dụng ngân hàng" },
              { id: "B", text: "Tín dụng thương mại", isCorrect: true },
              { id: "C", text: "Tín dụng tiêu dùng" },
              { id: "D", text: "Tín dụng nhà nước" }
            ],
            explanation: "Chính xác! Tín dụng thương mại là quan hệ tín dụng giữa các doanh nghiệp mua bán chịu hoặc trả chậm hàng hoá cho nhau."
          },
          {
            id: "mcq_cr_2",
            question: "Cơ quan đại diện Nhà nước phát hành Trái phiếu Chính phủ là:",
            options: [
              { id: "A", text: "Bộ Tài chính", isCorrect: true },
              { id: "B", text: "Bộ Công Thương" },
              { id: "C", text: "Ngân hàng Ngoại thương" },
              { id: "D", text: "Ủy ban Chứng khoán" }
            ],
            explanation: "Đúng! Bộ Tài chính là cơ quan đại diện Nhà nước phát hành Trái phiếu chính phủ để huy động vốn đầu tư phát triển đất nước."
          },
          {
            id: "mcq_cr_3",
            question: "Khoản vay nào sau đây thuộc hình thức tín dụng tiêu dùng?",
            options: [
              { id: "A", text: "Sinh viên mua laptop trả góp qua công ty tài chính", isCorrect: true },
              { id: "B", text: "Nhà máy dệt mua chịu bông sợi từ nhà cung ứng" },
              { id: "C", text: "Kho bạc Nhà nước huy động vốn qua công trái" },
              { id: "D", text: "Ngân hàng Nhà nước tái cấp vốn cho ngân hàng thương mại" }
            ],
            explanation: "Chính xác! Tín dụng tiêu dùng phục vụ trực tiếp nhu cầu mua sắm sinh hoạt cá nhân của người dân."
          },
          {
            id: "mcq_cr_4",
            question: "Hậu quả nghiêm trọng nhất của việc chậm thanh toán nợ vay ngân hàng là:",
            options: [
              { id: "A", text: "Bị ghi nhận nợ xấu trên hệ thống CIC và bị hạn chế vay vốn trong 3-5 năm", isCorrect: true },
              { id: "B", text: "Chỉ bị nhân viên gọi điện nhắc nhở nhẹ nhàng" },
              { id: "C", text: "Được ngân hàng xóa nợ tự động" },
              { id: "D", text: "Được tặng thêm điểm thưởng tín dụng" }
            ],
            explanation: "Đúng! Lịch sử tín dụng xấu trên CIC sẽ khiến bạn mất hoàn toàn cơ hội vay vốn mua nhà, xe hoặc kinh doanh trong tương lai."
          }
        ],
        tfQuestions: [
          {
            id: "tf_cr_1",
            statement: "Hoạt động cho vay học sinh, sinh viên có hoàn cảnh khó khăn của Ngân hàng Chính sách xã hội mang mục đích kinh doanh tìm kiếm lợi nhuận.",
            answer: false,
            explanation: "Không tán thành (Sai). Tín dụng nhà nước qua Ngân hàng Chính sách xã hội hoạt động hoàn toàn phi lợi nhuận nhằm thực hiện an sinh xã hội."
          },
          {
            id: "tf_cr_2",
            statement: "Tín dụng thương mại là quan hệ vay mượn tiền mặt trực tiếp giữa cá nhân người mua và cửa hàng bán lẻ.",
            answer: false,
            explanation: "Không tán thành (Sai). Tín dụng thương mại là quan hệ giữa các DOANH NGHIỆP mua bán chịu HÀNG HÓA cho nhau."
          },
          {
            id: "tf_cr_3",
            statement: "Người sử dụng thẻ tín dụng có thể chi tiêu trước và hoàn trả sau trong khoảng thời gian miễn lãi (thường 45-55 ngày) của ngân hàng.",
            answer: true,
            explanation: "Tán thành (Đúng). Đây là tính năng thanh toán trả chậm thông minh của thẻ tín dụng nếu biết quản lý chi tiêu kỷ luật."
          },
          {
            id: "tf_cr_4",
            statement: "Khi vay tín chấp tại ngân hàng, người vay bắt buộc phải mang giấy tờ nhà đất hoặc ô tô đến thế chấp.",
            answer: false,
            explanation: "Không tán thành (Sai). Cho vay tín chấp dựa trên uy tín và khả năng chứng minh thu nhập của người vay, KHÔNG yêu cầu tài sản thế chấp."
          }
        ]
      },
      {
        id: "node_cr_4",
        stepNumber: "04",
        type: "scenario",
        icon: "target",
        title: "Tình huống: Vay vốn HSSV & Cảnh báo Tín dụng đen",
        subtitle: "Ứng dụng phân tích quyết định tài chính và phòng ngừa rủi ro",
        xp: 50,
        duration: "5 phút",
        scenarios: [
          {
            id: "sc_cr_1",
            tag: "Tín dụng nhà nước",
            title: "Tình huống 1: Gói vay ưu đãi HSSV theo Quyết định 157",
            prompt: "Bạn Nam là sinh viên năm nhất có hoàn cảnh gia đình khó khăn. Nam muốn tiếp tục theo học đại học nhưng lo lắng về tiền học phí và sinh hoạt phí. Theo em, Nam có thể tiếp cận kênh tín dụng nào của Nhà nước và lãi suất ra sao?",
            quickChips: ["Ngân hàng Chính sách Xã hội", "Lãi suất ưu đãi", "Phi lợi nhuận"],
            guide: "• Kênh tín dụng: Vay vốn qua Ngân hàng Chính sách xã hội (chi nhánh cấp xã/phường hoặc ủy thác qua Đoàn Thanh niên/Hội Phụ nữ).\n• Đặc điểm: Lãi suất siêu ưu đãi, không yêu cầu tài sản thế chấp và chỉ phải hoàn trả sau khi tốt nghiệp ra trường có việc làm."
          },
          {
            id: "sc_cr_2",
            tag: "Tín dụng thương mại",
            title: "Tình huống 2: Doanh nghiệp A xuất hàng bán chịu cho Siêu thị B",
            prompt: "Công ty thực phẩm A xuất lô hàng 500 triệu đồng cho hệ thống siêu thị B và thỏa thuận siêu thị B được thanh toán sau 45 ngày. Đây là hình thức tín dụng gì? Nếu siêu thị B chậm trả, công ty A sẽ chịu rủi ro nào?",
            quickChips: ["Tín dụng thương mại", "Hàng hóa làm vốn", "Rủi ro dòng tiền"],
            guide: "• Hình thức: Tín dụng thương mại (mua bán chịu giữa hai doanh nghiệp).\n• Rủi ro của bên bán: Công ty A bị đọng vốn, thiếu hụt dòng tiền để trả lương công nhân và nhập nguyên liệu sản xuất mới."
          },
          {
            id: "sc_cr_3",
            tag: "Cảnh báo lừa đảo",
            title: "Tình huống 3: Nhận diện bẫy vay tiền qua mạng xã hội",
            prompt: "Một người tự xưng là nhân viên ngân hàng nhắn tin hỗ trợ sinh viên vay 20 triệu không cần chứng minh thu nhập, nhưng yêu cầu nộp trước 1.5 triệu 'phí duyệt hồ sơ nhanh'. Em sẽ xử lý thế nào?",
            quickChips: ["Lừa đảo chiếm đoạt", "Tuyệt đối không chuyển tiền", "Báo cơ quan công an"],
            guide: "• Khẳng định: 100% là thủ đoạn lừa đảo giả mạo tín dụng.\n• Xử lý: Tuyệt đối KHÔNG chuyển tiền phí trước. Ngân hàng chính quy luôn trừ các khoản phí hợp pháp (nếu có) trực tiếp vào số tiền giải ngân, không bao giờ yêu cầu chuyển khoản riêng vào tài khoản cá nhân."
          }
        ]
      }
    ]
  }
];

export default function LearningRoadmap({ onAsk, T, userName = "Phát Nguyễn Tấn" }) {
  const [selectedModuleId, setSelectedModuleId] = useState("module_inflation");
  const [activeSession, setActiveSession] = useState(null);
  const [completedModalNode, setCompletedModalNode] = useState(null); // Node vừa hoàn thành để hiện pháo hoa chúc mừng

  // Lưu trữ tiến độ học tập vào localStorage
  const [completedNodes, setCompletedNodes] = useState(() => {
    try {
      const saved = localStorage.getItem("loc_roadmap_completed");
      return saved ? JSON.parse(saved) : { node_inf_1: true }; // Mặc định mở bài 1
    } catch {
      return { node_inf_1: true };
    }
  });

  const [userXp, setUserXp] = useState(() => {
    try {
      const saved = localStorage.getItem("loc_roadmap_xp");
      return saved ? parseInt(saved, 10) : 120;
    } catch {
      return 120;
    }
  });

  const currentModule = useMemo(() => {
    return ROADMAP_MODULES.find((m) => m.id === selectedModuleId) || ROADMAP_MODULES[1];
  }, [selectedModuleId]);

  // Ref và state đo tọa độ chính xác của các chặng để vẽ đường uốn lượn nối trọn vẹn Chặng 01 -> 02 -> 03 -> 04
  const containerRef = useRef(null);
  const nodeRefs = useRef({});
  const [pathData, setPathData] = useState("");

  useEffect(() => {
    const updatePath = () => {
      if (!containerRef.current) return;
      const containerRect = containerRef.current.getBoundingClientRect();
      const points = [];

      currentModule.nodes.forEach((node) => {
        const el = nodeRefs.current[node.id];
        if (el) {
          const rect = el.getBoundingClientRect();
          const x = rect.left - containerRect.left + rect.width / 2;
          const y = rect.top - containerRect.top + rect.height / 2;
          points.push({ x, y });
        }
      });

      if (points.length < 2) return;

      let d = `M ${points[0].x} ${points[0].y}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const dy = p2.y - p1.y;
        const cy1 = p1.y + dy * 0.5;
        const cy2 = p2.y - dy * 0.5;
        d += ` C ${p1.x} ${cy1}, ${p2.x} ${cy2}, ${p2.x} ${p2.y}`;
      }

      setPathData(d);
    };

    updatePath();
    const t1 = setTimeout(updatePath, 60);
    const t2 = setTimeout(updatePath, 250);
    window.addEventListener("resize", updatePath);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", updatePath);
    };
  }, [selectedModuleId, currentModule]);

  const markNodeComplete = (nodeId, earnedXp = 30) => {
    const nextCompleted = { ...completedNodes, [nodeId]: true };
    setCompletedNodes(nextCompleted);
    const nextXp = userXp + earnedXp;
    setUserXp(nextXp);
    try {
      localStorage.setItem("loc_roadmap_completed", JSON.stringify(nextCompleted));
      localStorage.setItem("loc_roadmap_xp", String(nextXp));
    } catch {}
    
    // Hiện modal chúc mừng
    const nodeObj = currentModule.nodes.find(n => n.id === nodeId);
    if (nodeObj) {
      setCompletedModalNode({ ...nodeObj, earnedXp });
    }
  };

  const completedCountInModule = useMemo(() => {
    return currentModule.nodes.filter(n => !!completedNodes[n.id]).length;
  }, [currentModule, completedNodes]);

  const modulePercent = Math.round((completedCountInModule / currentModule.nodes.length) * 100);

  const currentDateVN = useMemo(() => {
    const now = new Date();
    const days = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
    return `${days[now.getDay()]}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}`;
  }, []);

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", paddingBottom: 40 }}>
      {/* ── GAMIFICATION STATUS HUD (THANH CHỈ SỐ GAME) ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#FFFFFF",
          border: "1.5px solid #E2E8F0",
          borderRadius: 18,
          padding: "10px 16px",
          marginBottom: 16,
          boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Streak Flame */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 18 }}>🔥</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#EA580C", lineHeight: 1.1 }}>3</div>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" }}>Ngày chuỗi</div>
            </div>
          </div>

          <div style={{ width: 1, height: 24, background: "#E2E8F0" }} />

          {/* XP Gems */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 18 }}>⭐</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#D97706", lineHeight: 1.1 }}>{userXp}</div>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" }}>Điểm XP</div>
            </div>
          </div>
        </div>

        {/* Trình độ hiện tại */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "5px 12px",
            borderRadius: 999,
            background: `${currentModule.color}15`,
            color: currentModule.color,
            fontSize: 11,
            fontWeight: 800,
          }}
        >
          <Trophy size={13} color={currentModule.color} />
          <span>Bậc Thầy Tài Chính</span>
        </div>
      </div>

      {/* ── 3 THẺ CHỦ ĐỀ HỌC TẬP (3D INTERACTIVE CARDS) ── */}
      <div style={{ marginBottom: 16 }}>
        {/* 3 Thẻ chủ đề hiện đại (3D interactive cards) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          {ROADMAP_MODULES.map((m) => {
            const active = m.id === selectedModuleId;
            return (
              <button
                key={m.id}
                onClick={() => setSelectedModuleId(m.id)}
                style={{
                  padding: "14px 8px",
                  borderRadius: 16,
                  border: active ? `2.5px solid ${m.color}` : "1.5px solid #E2E8F0",
                  background: active ? m.colorGradient : "#FFFFFF",
                  color: active ? "#FFFFFF" : "#334155",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  boxShadow: active ? `0 8px 18px ${m.color}45` : "0 2px 6px rgba(0,0,0,0.03)",
                  transform: active ? "translateY(-2px)" : "translateY(0)",
                  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* Biểu tượng lớn */}
                <span style={{ fontSize: 26, lineHeight: 1 }}>{m.iconSymbol}</span>

                <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
                  {m.badgeLabel}
                </span>

                {/* Chấm tròn phát sáng khi active */}
                {active && (
                  <span
                    style={{
                      position: "absolute",
                      top: 6,
                      right: 6,
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#FFFFFF",
                      boxShadow: "0 0 6px #FFFFFF",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── BẢN ĐỒ CHÚ THÍCH CÁC CHẶNG HỌC ── */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1.5px solid #E2E8F0",
          borderRadius: 20,
          padding: "14px 16px",
          marginBottom: 20,
          boxShadow: "0 3px 10px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "flex", alignItems: "center", gap: 5 }}>
          <Compass size={13} color={currentModule.color} />
          <span>Chú thích các chặng thử thách</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#F8FAFC", borderRadius: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: currentModule.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>
              🎓
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#0F172A" }}>Kiến thức</div>
              <div style={{ fontSize: 9.5, color: "#64748B" }}>Khái niệm, đo lường</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#F8FAFC", borderRadius: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: currentModule.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>
              🧩
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#0F172A" }}>Kiến thức</div>
              <div style={{ fontSize: 9.5, color: "#64748B" }}>Cơ chế, Nhà nước</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#F8FAFC", borderRadius: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: currentModule.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>
              ⚡
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#0F172A" }}>Luyện tập</div>
              <div style={{ fontSize: 9.5, color: "#64748B" }}>Trắc nghiệm & Đúng/Sai</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#F8FAFC", borderRadius: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: currentModule.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>
              🎯
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#0F172A" }}>Tình huống</div>
              <div style={{ fontSize: 9.5, color: "#64748B" }}>Tự luận & Vận dụng</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── CON ĐƯỜNG UỐN LƯỢN GAMIFIED (DUOLINGO RIVER ROADMAP) ── */}
      <div
        style={{
          background: `radial-gradient(circle at 50% 0%, ${currentModule.lightBg} 0%, #FFFFFF 85%)`,
          borderRadius: 28,
          border: `2px solid ${currentModule.border}`,
          padding: "24px 18px 40px 18px",
          position: "relative",
          boxShadow: `0 12px 36px rgba(0,0,0,0.06), 0 0 0 1px ${currentModule.color}15`,
          overflow: "hidden",
        }}
      >
        {/* Banner tiêu đề lộ trình với hiệu ứng phát sáng */}
        <div style={{ textAlign: "center", marginBottom: 36, position: "relative", zIndex: 3 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 22px",
              borderRadius: 999,
              background: currentModule.colorGradient,
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: 13.5,
              letterSpacing: "0.04em",
              boxShadow: `0 6px 18px ${currentModule.color}50`,
            }}
          >
            <span>{currentModule.iconSymbol}</span>
            <span>{currentModule.badgeLabel}</span>
          </div>

          <p style={{ fontSize: 12, color: "#64748B", marginTop: 8, maxWidth: 380, margin: "8px auto 0", lineHeight: 1.5 }}>
            {currentModule.desc}
          </p>

          {/* Thanh phần trăm hoàn thành */}
          <div style={{ width: 200, height: 7, background: "#E2E8F0", borderRadius: 999, margin: "12px auto 0", overflow: "hidden" }}>
            <div
              style={{
                width: `${modulePercent}%`,
                height: "100%",
                background: currentModule.colorGradient,
                borderRadius: 999,
                transition: "width 0.4s ease",
              }}
            />
          </div>
        </div>

        {/* ── CÁC NODE TRÒN 3D DỌC THEO CON ĐƯỜNG & SVG NỐI CHẶNG ── */}
        <div
          ref={containerRef}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 38,
            position: "relative",
            zIndex: 2,
          }}
        >
          {/* SVG ĐƯỜNG CONG UỐN LƯỢN NỐI TRỌN VẸN 4 CHẶNG (DUOLINGO WINDING TRAIL) */}
          <svg
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 1,
              overflow: "visible",
            }}
          >
            <path
              d={pathData || "M 85 38 C 85 119, 195 119, 195 200 C 195 281, 90 281, 90 362 C 90 443, 175 443, 175 524"}
              stroke={currentModule.border}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="10 8"
              fill="none"
            />
            <path
              d={pathData || "M 85 38 C 85 119, 195 119, 195 200 C 195 281, 90 281, 90 362 C 90 443, 175 443, 175 524"}
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {currentModule.nodes.map((node, index) => {
            const isCompleted = !!completedNodes[node.id];
            const isNextToPlay = !isCompleted && (index === 0 || !!completedNodes[currentModule.nodes[index - 1]?.id]);

            // Tọa độ zíc zắc lệch trái/phải: [-55px, 55px, -50px, 35px]
            const xOffsets = [-55, 55, -50, 35];
            const xOffset = xOffsets[index % xOffsets.length];

            const NodeIcon = node.icon === "grad" ? GraduationCap : node.icon === "puzzle" ? Puzzle : node.icon === "lightning" ? Zap : Target;

            return (
              <div
                key={node.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  transform: `translateX(${xOffset}px)`,
                  position: "relative",
                  zIndex: 2,
                }}
              >
                {/* Bong bóng nói "CHẠM ĐỂ BẮT ĐẦU" nhấp nháy trên node tiếp theo */}
                {isNextToPlay && (
                  <div
                    style={{
                      position: "absolute",
                      top: -32,
                      background: "#0F172A",
                      color: "#FFFFFF",
                      padding: "4px 10px",
                      borderRadius: 12,
                      fontSize: 10,
                      fontWeight: 800,
                      boxShadow: "0 4px 12px rgba(15,23,42,0.25)",
                      whiteSpace: "nowrap",
                      animation: "bouncePrompt 1.8s infinite",
                    }}
                  >
                    BẮT ĐẦU!
                    <div
                      style={{
                        position: "absolute",
                        bottom: -4,
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: 0,
                        height: 0,
                        borderLeft: "5px solid transparent",
                        borderRight: "5px solid transparent",
                        borderTop: "5px solid #0F172A",
                      }}
                    />
                  </div>
                )}

                {/* Vòng hào quang nếu đã hoàn thành (Stars badge) */}
                {isCompleted && (
                  <div
                    style={{
                      position: "absolute",
                      top: -12,
                      display: "flex",
                      gap: 2,
                      zIndex: 4,
                    }}
                  >
                    <span style={{ fontSize: 13 }}>⭐</span>
                    <span style={{ fontSize: 13, transform: "translateY(-3px)" }}>⭐</span>
                    <span style={{ fontSize: 13 }}>⭐</span>
                  </div>
                )}

                {/* NÚT TRÒN DUOLINGO 3D CHUNKY BUTTON */}
                <button
                  ref={(el) => (nodeRefs.current[node.id] = el)}
                  onClick={() => setActiveSession({ module: currentModule, node, subStep: 0, currentIdx: 0 })}
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: "50%",
                    border: isCompleted
                      ? "3px solid #34D399"
                      : isNextToPlay
                      ? `3.5px solid #FFFFFF`
                      : `2.5px solid ${currentModule.border}`,
                    background: isCompleted
                      ? "linear-gradient(135deg, #10B981, #059669)"
                      : isNextToPlay
                      ? currentModule.colorGradient
                      : "#FFFFFF",
                    color: isCompleted || isNextToPlay ? "#FFFFFF" : "#64748B",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: isCompleted
                      ? "0 7px 0 #047857, 0 12px 24px rgba(16, 185, 129, 0.4)"
                      : isNextToPlay
                      ? `0 7px 0 ${currentModule.color}cc, 0 12px 24px ${currentModule.color}50`
                      : "0 5px 0 #CBD5E1, 0 6px 14px rgba(0,0,0,0.06)",
                    transition: "all 0.15s ease",
                    position: "relative",
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = "translateY(5px)";
                    e.currentTarget.style.boxShadow = isCompleted
                      ? "0 2px 0 #047857"
                      : isNextToPlay
                      ? `0 2px 0 ${currentModule.color}cc`
                      : "0 2px 0 #CBD5E1";
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = "translateY(0px)";
                    e.currentTarget.style.boxShadow = isCompleted
                      ? "0 7px 0 #047857, 0 12px 24px rgba(16, 185, 129, 0.4)"
                      : isNextToPlay
                      ? `0 7px 0 ${currentModule.color}cc, 0 12px 24px ${currentModule.color}50`
                      : "0 5px 0 #CBD5E1, 0 6px 14px rgba(0,0,0,0.06)";
                  }}
                >
                  {isCompleted ? (
                    <Check size={36} strokeWidth={3.5} />
                  ) : (
                    <NodeIcon size={34} strokeWidth={2.4} />
                  )}
                </button>

                {/* THẺ THÔNG TIN DƯỚI NÚT */}
                <div
                  style={{
                    marginTop: 8,
                    background: "#FFFFFF",
                    border: "1.5px solid #E2E8F0",
                    borderRadius: 14,
                    padding: "4px 12px",
                    boxShadow: "0 3px 8px rgba(0,0,0,0.05)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1,
                    maxWidth: 160,
                    textAlign: "center",
                  }}
                >
                  <span style={{ fontSize: 9, fontWeight: 800, color: currentModule.color, textTransform: "uppercase" }}>
                    CHẶNG {node.stepNumber} • +{node.xp} XP
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#1E293B",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      maxWidth: 140,
                    }}
                  >
                    {node.title.replace("Kiến thức: ", "").replace("Luyện tập: ", "").replace("Tình huống: ", "")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── MODAL HỌC TẬP & LÀM BÀI TẬP SIÊU ĐẸP & SINH ĐỘNG ── */}
      {activeSession && (
        <InteractiveLearningModal
          session={activeSession}
          onClose={() => setActiveSession(null)}
          onCompleteNode={(nodeId, xp) => {
            markNodeComplete(nodeId, xp);
          }}
          onAsk={onAsk}
          currentDateVN={currentDateVN}
          userName={userName}
        />
      )}

      {/* ── MODAL CHÚC MỪNG HOÀN THÀNH (CONGRATULATIONS / VICTORY) ── */}
      {completedModalNode && (
        <VictoryCelebrationModal
          node={completedModalNode}
          onClose={() => setCompletedModalNode(null)}
          themeColor={currentModule.color}
        />
      )}

      {/* Animation keyframes inline */}
      <style>{`
        @keyframes bouncePrompt {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: MÀN HÌNH HỌC TẬP TƯƠNG TÁC (TỐI ƯU GIAO DIỆN HIỆN ĐẠI, THU HÚT)
// ─────────────────────────────────────────────────────────────────────────────
function InteractiveLearningModal({ session, onClose, onCompleteNode, onAsk, currentDateVN, userName }) {
  const { module, node } = session;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userSelected, setUserSelected] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [scenarioAnswer, setScenarioAnswer] = useState("");
  const [showScenarioGuide, setShowScenarioGuide] = useState(false);
  const [practiceMode, setPracticeMode] = useState("mcq"); // "mcq" | "tf"

  const themeColor = module.color;

  const totalQuestions = useMemo(() => {
    if (node.type === "theory") return node.content.length;
    if (node.type === "practice") {
      return practiceMode === "mcq" ? node.mcqQuestions.length : node.tfQuestions.length;
    }
    if (node.type === "scenario") return node.scenarios.length;
    return 1;
  }, [node, practiceMode]);

  const progressPercent = Math.min(100, Math.round(((currentIdx + 1) / totalQuestions) * 100));

  const handleNext = () => {
    if (currentIdx + 1 < totalQuestions) {
      setCurrentIdx(currentIdx + 1);
      setUserSelected(null);
      setIsAnswerSubmitted(false);
      setScenarioAnswer("");
      setShowScenarioGuide(false);
    } else {
      if (node.type === "practice" && practiceMode === "mcq" && node.tfQuestions?.length) {
        setPracticeMode("tf");
        setCurrentIdx(0);
        setUserSelected(null);
        setIsAnswerSubmitted(false);
      } else {
        onCompleteNode(node.id, node.xp || 30);
        onClose();
      }
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(8px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 440,
          maxHeight: "92vh",
          backgroundColor: "#FAF9F5",
          borderRadius: 28,
          border: `2px solid ${module.border}`,
          boxShadow: `0 25px 60px rgba(0,0,0,0.35), 0 0 40px ${themeColor}20`,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* ── HEADER THANH ĐIỀU KHIỂN & CHỈ SỐ SINH VIÊN ── */}
        <div style={{ padding: "16px 20px 12px", borderBottom: "1.5px solid #E2E8F0", background: "#FFFFFF" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: "#0F172A" }}>
                Xin chào, {userName}
              </div>
              <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>
                {currentDateVN}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {/* Hearts / Streak icon */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  padding: "3px 8px",
                  borderRadius: 999,
                  background: "#FEE2E2",
                  color: "#DC2626",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <Heart size={12} fill="#DC2626" />
                <span>5</span>
              </div>

              {/* Avatar tròn */}
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: themeColor,
                  color: "#FFFFFF",
                  fontWeight: 800,
                  fontSize: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 2px 8px ${themeColor}50`,
                }}
              >
                {userName.charAt(0)}
              </div>

              {/* Nút thoát X */}
              <button
                onClick={onClose}
                style={{
                  background: "#F1F5F9",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748B",
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "background 0.15s ease",
                }}
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Thanh tiến độ rực rỡ với hiệu ứng lượn */}
          <div style={{ width: "100%", height: 10, backgroundColor: "#E2E8F0", borderRadius: 999, overflow: "hidden", position: "relative" }}>
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                background: module.colorGradient,
                borderRadius: 999,
                transition: "width 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            />
          </div>
        </div>

        {/* ── BODY NỘI DUNG MÀN HÌNH (SCROLLABLE) ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>
          {/* Subtitle badge */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                color: themeColor,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              {node.type === "theory" && <>🎓 Kiến thức cốt lõi</>}
              {node.type === "practice" && (practiceMode === "mcq" ? <>⚡ Hình thức 1: Trắc nghiệm 4 lựa chọn</> : <>⚡ Hình thức 2: Đúng- Sai</>)}
              {node.type === "scenario" && <>🎯 Hình thức 3: Thử thách tình huống</>}
            </span>

            <span style={{ fontSize: 11, fontWeight: 800, color: "#94A3B8" }}>
              {currentIdx + 1} / {totalQuestions}
            </span>
          </div>

          {/* ────────────────── 1. MÀN HÌNH KIẾN THỨC ────────────────── */}
          {node.type === "theory" && (
            <div>
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1.5px solid #E2E8F0",
                  borderRadius: 20,
                  padding: "18px 20px",
                  boxShadow: "0 6px 18px rgba(0,0,0,0.04)",
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    display: "inline-block",
                    padding: "3px 10px",
                    borderRadius: 999,
                    background: `${themeColor}15`,
                    color: themeColor,
                    fontSize: 10.5,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    marginBottom: 8,
                  }}
                >
                  Mục {currentIdx + 1}
                </div>
                <h4 style={{ fontSize: 15.5, fontWeight: 800, color: "#0F172A", margin: "0 0 10px 0", lineHeight: 1.4 }}>
                  {node.content[currentIdx].heading}
                </h4>
                <div style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.7, whiteSpace: "pre-line" }}>
                  {node.content[currentIdx].text}
                </div>
              </div>
            </div>
          )}

          {/* ────────────────── 2. MÀN HÌNH LUYỆN TẬP - HÌNH THỨC 1 (MCQ 4 LỰA CHỌN) ────────────────── */}
          {node.type === "practice" && practiceMode === "mcq" && (
            <div>
              {/* Thẻ câu hỏi */}
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1.5px solid #E2E8F0",
                  borderRadius: 20,
                  padding: "18px 20px",
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: "#0F172A",
                  lineHeight: 1.55,
                  boxShadow: "0 4px 14px rgba(0,0,0,0.03)",
                  marginBottom: 18,
                }}
              >
                {node.mcqQuestions[currentIdx].question}
              </div>

              {/* 4 Nút Lựa Chọn Trắc Nghiệm Đậm Chất Game */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {node.mcqQuestions[currentIdx].options.map((opt) => {
                  const isSelected = userSelected === opt.id;
                  let bg = "#FFFFFF";
                  let border = "2px solid #E2E8F0";
                  let color = "#1E293B";
                  let shadow = "0 3px 0 #E2E8F0";

                  if (isSelected) {
                    bg = `${themeColor}15`;
                    border = `2.5px solid ${themeColor}`;
                    color = themeColor;
                    shadow = `0 4px 0 ${themeColor}80`;
                  }

                  if (isAnswerSubmitted) {
                    if (opt.isCorrect) {
                      bg = "#ECFDF5";
                      border = "2.5px solid #10B981";
                      color = "#047857";
                      shadow = "0 4px 0 #059669";
                    } else if (isSelected && !opt.isCorrect) {
                      bg = "#FEF2F2";
                      border = "2.5px solid #EF4444";
                      color = "#B91C1C";
                      shadow = "0 4px 0 #DC2626";
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      disabled={isAnswerSubmitted}
                      onClick={() => setUserSelected(opt.id)}
                      style={{
                        padding: "14px 18px",
                        borderRadius: 16,
                        border,
                        background: bg,
                        color,
                        textAlign: "left",
                        fontSize: 13.5,
                        fontWeight: 700,
                        cursor: isAnswerSubmitted ? "default" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        boxShadow: shadow,
                        transform: isSelected ? "translateY(2px)" : "translateY(0)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: "50%",
                          background: isSelected ? themeColor : "#F1F5F9",
                          color: isSelected ? "#FFFFFF" : "#64748B",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {opt.id}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Giải thích câu hỏi */}
              {isAnswerSubmitted && (
                <div
                  style={{
                    marginTop: 16,
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12.5,
                    color: "#334155",
                    lineHeight: 1.6,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                    <Lightbulb size={15} color={themeColor} />
                    Gợi ý giải thích từ SGK (trang 69):
                  </strong>
                  {node.mcqQuestions[currentIdx].explanation}
                </div>
              )}
            </div>
          )}

          {/* ────────────────── 3. MÀN HÌNH LUYỆN TẬP - HÌNH THỨC 2 (ĐÚNG - SAI) ────────────────── */}
          {node.type === "practice" && practiceMode === "tf" && (
            <div>
              {/* Thẻ mệnh đề */}
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1.5px solid #E2E8F0",
                  borderRadius: 20,
                  padding: "18px 20px",
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: "#0F172A",
                  lineHeight: 1.55,
                  boxShadow: "0 4px 14px rgba(0,0,0,0.03)",
                  marginBottom: 22,
                }}
              >
                {node.tfQuestions[currentIdx].statement}
              </div>

              {/* HAI NÚT 3D KHỔNG LỒ: TÁN THÀNH (ĐÚNG) vs KHÔNG TÁN THÀNH (SAI) */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <button
                  disabled={isAnswerSubmitted}
                  onClick={() => setUserSelected(true)}
                  style={{
                    padding: "20px 14px",
                    borderRadius: 20,
                    border: userSelected === true ? "3px solid #16A34A" : "2px solid #BBF7D0",
                    background: userSelected === true ? "#DCFCE7" : "#FFFFFF",
                    cursor: isAnswerSubmitted ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: userSelected === true ? "0 6px 0 #15803D" : "0 4px 0 #86EFAC",
                    transform: userSelected === true ? "translateY(3px)" : "translateY(0)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <CheckCircle2 size={44} color="#16A34A" strokeWidth={2.6} />
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: "#15803D" }}>Tán thành (ĐÚNG)</span>
                </button>

                <button
                  disabled={isAnswerSubmitted}
                  onClick={() => setUserSelected(false)}
                  style={{
                    padding: "20px 14px",
                    borderRadius: 20,
                    border: userSelected === false ? "3px solid #DC2626" : "2px solid #FECACA",
                    background: userSelected === false ? "#FEE2E2" : "#FFFFFF",
                    cursor: isAnswerSubmitted ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: userSelected === false ? "0 6px 0 #B91C1C" : "0 4px 0 #FCA5A5",
                    transform: userSelected === false ? "translateY(3px)" : "translateY(0)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <XCircle size={44} color="#DC2626" strokeWidth={2.6} />
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: "#B91C1C" }}>Không tán thành (SAI)</span>
                </button>
              </div>

              {/* Giải thích Đúng / Sai */}
              {isAnswerSubmitted && (
                <div
                  style={{
                    marginTop: 18,
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12.5,
                    color: "#334155",
                    lineHeight: 1.6,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                    <Lightbulb size={15} color={themeColor} />
                    Phân tích từ SGK (trang 69):
                  </strong>
                  {node.tfQuestions[currentIdx].explanation}
                </div>
              )}
            </div>
          )}

          {/* ────────────────── 4. MÀN HÌNH TÌNH HUỐNG - HÌNH THỨC 3 (TRẢ LỜI NGẮN) ────────────────── */}
          {node.type === "scenario" && (
            <div>
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1.5px solid #E2E8F0",
                  borderRadius: 20,
                  padding: "18px 20px",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.03)",
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: `${themeColor}15`,
                      color: themeColor,
                      textTransform: "uppercase",
                    }}
                  >
                    {node.scenarios[currentIdx].tag || "Tình huống"}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748B" }}>
                    {node.scenarios[currentIdx].title}
                  </span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", lineHeight: 1.55 }}>
                  {node.scenarios[currentIdx].prompt}
                </div>
              </div>

              {/* Quick suggestion chips (Gợi ý từ khóa phản tư nhanh) */}
              {node.scenarios[currentIdx].quickChips && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  {node.scenarios[currentIdx].quickChips.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setScenarioAnswer((prev) => (prev ? `${prev}, ${chip}` : chip))}
                      style={{
                        padding: "5px 10px",
                        borderRadius: 999,
                        border: "1px dashed #CBD5E1",
                        background: "#FFFFFF",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#475569",
                        cursor: "pointer",
                      }}
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Textarea nhập câu trả lời */}
              <div style={{ marginBottom: 12 }}>
                <textarea
                  value={scenarioAnswer}
                  onChange={(e) => setScenarioAnswer(e.target.value)}
                  placeholder="Nhập câu trả lời hoặc suy nghĩ của bạn tại đây..."
                  rows={4}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "14px",
                    borderRadius: 16,
                    border: "1.5px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: 13.5,
                    fontFamily: "inherit",
                    color: "#1E293B",
                    resize: "none",
                    outline: "none",
                    boxShadow: "inset 0 1px 3px rgba(0,0,0,0.04)",
                  }}
                />
              </div>

              {/* Nút hành động */}
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowScenarioGuide(!showScenarioGuide)}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: 12,
                    border: "1.5px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#475569",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <BookOpen size={14} />
                  {showScenarioGuide ? "Ẩn gợi ý SGK" : "Xem gợi ý SGK (tr. 70)"}
                </button>

                {onAsk && (
                  <button
                    type="button"
                    onClick={() => {
                      onAsk(`Tuấn ơi, hãy nhận xét giúp mình câu trả lời này cho tình huống: "${node.scenarios[currentIdx].prompt}". Câu trả lời của mình là: "${scenarioAnswer || 'Mình chưa rõ cách trả lời, nhờ Tuấn gợi mở giúp'}"`);
                      onClose();
                    }}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: 12,
                      border: "none",
                      background: themeColor,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#FFFFFF",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      boxShadow: `0 4px 10px ${themeColor}40`,
                    }}
                  >
                    <MessageCircle size={14} />
                    Hỏi Cố vấn Tuấn
                  </button>
                )}
              </div>

              {showScenarioGuide && (
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12.5,
                    color: "#334155",
                    lineHeight: 1.6,
                    whiteSpace: "pre-line",
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "block", marginBottom: 4 }}>
                    📖 Nhận xét chuẩn sư phạm (tr. 69-70):
                  </strong>
                  {node.scenarios[currentIdx].guide}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── FOOTER: NÚT TIẾP TỤC ĐẶC TRƯNG CHUNKY BUTTON ── */}
        <div style={{ padding: "14px 20px 18px", borderTop: "1.5px solid #E2E8F0", background: "#FFFFFF" }}>
          {node.type === "practice" && !isAnswerSubmitted ? (
            <button
              disabled={userSelected === null}
              onClick={() => setIsAnswerSubmitted(true)}
              style={{
                width: "100%",
                padding: "15px",
                borderRadius: 16,
                border: "none",
                background: userSelected !== null ? module.colorGradient : "#E2E8F0",
                color: userSelected !== null ? "#FFFFFF" : "#94A3B8",
                fontSize: 14.5,
                fontWeight: 800,
                cursor: userSelected !== null ? "pointer" : "not-allowed",
                boxShadow: userSelected !== null ? `0 6px 18px ${themeColor}50` : "none",
                transition: "all 0.15s ease",
              }}
            >
              Kiểm tra đáp án
            </button>
          ) : (
            <button
              onClick={handleNext}
              style={{
                width: "100%",
                padding: "15px",
                borderRadius: 16,
                border: "none",
                background: module.colorGradient,
                color: "#FFFFFF",
                fontSize: 14.5,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: `0 6px 18px ${themeColor}50`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <span>Tiếp tục</span>
              <ChevronRight size={19} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: MODAL CHÚC MỪNG HOÀN THÀNH BÀI HỌC (VICTORY CELEBRATION)
// ─────────────────────────────────────────────────────────────────────────────
function VictoryCelebrationModal({ node, onClose, themeColor }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(8px)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 380,
          background: "#FFFFFF",
          borderRadius: 28,
          border: `2px solid ${themeColor}`,
          boxShadow: `0 25px 60px rgba(0,0,0,0.35), 0 0 40px ${themeColor}30`,
          padding: "32px 24px",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        {/* Animated Trophy & Stars */}
        <div style={{ position: "relative", width: 90, height: 90 }}>
          <div
            style={{
              width: 90,
              height: 90,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #FEF08A, #F59E0B)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 44,
              boxShadow: "0 10px 25px rgba(245, 158, 11, 0.45)",
            }}
          >
            🏆
          </div>
          <span style={{ position: "absolute", top: -8, right: -4, fontSize: 22 }}>✨</span>
          <span style={{ position: "absolute", bottom: 0, left: -6, fontSize: 20 }}>🎉</span>
        </div>

        <h3 style={{ fontSize: 19, fontWeight: 900, color: "#0F172A", margin: "4px 0 0" }}>
          HOÀN THÀNH XUẤT SẮC!
        </h3>

        <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.5, margin: 0 }}>
          Bạn vừa chinh phục thành công <strong>{node.title}</strong> và tích lũy thêm kiến thức tài chính vững vàng!
        </p>

        {/* Thống kê phần thưởng */}
        <div
          style={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            margin: "8px 0",
          }}
        >
          <div style={{ background: "#FEF3C7", borderRadius: 16, padding: "12px", border: "1px solid #FDE68A" }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#D97706" }}>+{node.earnedXp || 30}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#B45309" }}>ĐIỂM XP</div>
          </div>

          <div style={{ background: "#ECFDF5", borderRadius: 16, padding: "12px", border: "1px solid #A7F3D0" }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#059669" }}>⭐⭐⭐</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#047857" }}>HOÀN HẢO</div>
          </div>
        </div>

        {/* Nút trở về bản đồ */}
        <button
          onClick={onClose}
          style={{
            width: "100%",
            padding: "15px",
            borderRadius: 16,
            border: "none",
            background: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
            color: "#FFFFFF",
            fontSize: 15,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 6px 20px rgba(16, 185, 129, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <span>Tiếp tục chặng đua</span>
          <ArrowRight size={18} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
