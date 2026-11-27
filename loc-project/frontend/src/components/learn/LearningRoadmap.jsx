import React, { useState, useMemo } from "react";
import {
  GraduationCap, Sparkles, CheckCircle2, XCircle,
  HelpCircle, Target, Zap, Puzzle, ChevronRight,
  ArrowRight, RotateCcw, Award, Check, X,
  BookOpen, Info, MessageCircle, AlertCircle, Share2
} from "lucide-react";

// Dữ liệu ngân hàng bài học và câu hỏi chuẩn hóa
const ROADMAP_MODULES = [
  {
    id: "module_interest",
    index: "PHẦN 1",
    title: "LÃI SUẤT",
    badgeLabel: "PHẦN 1: LÃI SUẤT",
    color: "#EA580C", // Nâu cam đậm
    lightBg: "#FFF7ED",
    border: "#FDBA74",
    accent: "#EA580C",
    desc: "Bản chất lãi suất, lãi đơn vs lãi kép, phương pháp tính trả góp và tránh bẫy thẻ tín dụng",
    nodes: [
      {
        id: "node_theory_1",
        type: "theory",
        icon: "grad",
        title: "Kiến thức: Bản chất Lãi suất & Lãi kép",
        subtitle: "Lãi đơn, lãi kép và sức mạnh thời gian",
        content: [
          {
            heading: "1. Khái niệm Lãi suất & Lãi suất tháng",
            text: "Lãi suất là tỷ lệ phần trăm tiền lãi mà người vay phải trả cho người cho vay trên số tiền gốc trong một khoảng thời gian nhất định (thường tính theo năm). Khi tính theo tháng: Lãi suất tháng = Lãi suất năm / 12."
          },
          {
            heading: "2. Phân biệt Lãi đơn vs Lãi kép",
            text: "• Lãi đơn: Tiền lãi chỉ tính dựa trên số tiền gốc ban đầu trong suốt các kỳ hạn.\n• Lãi kép: Tiền lãi của kỳ này được cộng dồn vào gốc để tính lãi cho kỳ tiếp theo ('lãi mẹ đẻ lãi con'). Nhờ lãi kép, khoản tiền tích lũy tăng trưởng theo hàm số mũ theo thời gian."
          },
          {
            heading: "3. Bài học thực tiễn cho sinh viên",
            text: "Tiết kiệm đều đặn từ sớm (dù chỉ vài trăm nghìn mỗi tháng) sẽ tận dụng tối đa đòn bẩy lãi kép. Ngược lại, nếu nợ lãi kép (thẻ tín dụng, app vay), số tiền nợ sẽ phình to chóng mặt nếu không tất toán kịp thời."
          }
        ]
      },
      {
        id: "node_theory_2",
        type: "theory",
        icon: "puzzle",
        title: "Kiến thức: Phương pháp Tính Cho Vay Trả Góp",
        subtitle: "Dư nợ gốc ban đầu vs Dư nợ giảm dần",
        content: [
          {
            heading: "1. Phương pháp Dư nợ gốc ban đầu (Gốc chia đều, lãi cố định)",
            text: "• Tiền gốc mỗi tháng = Số tiền vay gốc / Số tháng vay\n• Tiền lãi mỗi tháng = Tiền gốc × Lãi suất tháng (Cố định bằng nhau)\n• Số tiền trả hằng tháng = Tiền gốc + Tiền lãi.\nƯu điểm: Dễ tính toán, số tiền trả mỗi tháng cố định. Nhược điểm: Tổng tiền lãi thực trả cao hơn."
          },
          {
            heading: "2. Phương pháp Dư nợ giảm dần (Tiền lãi giảm dần theo thời gian)",
            text: "• Tiền gốc mỗi tháng = Số tiền vay gốc / Số tháng vay\n• Dư nợ còn lại đầu tháng k = Tiền gốc vay ban đầu - Tổng gốc đã trả các tháng trước\n• Tiền lãi tháng k = Dư nợ còn lại đầu tháng k × Lãi suất tháng.\nƯu điểm: Tiền lãi giảm dần theo từng tháng, tổng tiền lãi thực tế phải trả thấp hơn so với phương pháp gốc ban đầu."
          },
          {
            heading: "3. Cảnh báo 'Trả góp 0% lãi suất'",
            text: "Nhiều gói trả góp '0%' vẫn thu 'Phí dịch vụ chuyển đổi kỳ hạn' (2-5%) và 'Phí bảo hiểm khoản vay' bắt buộc, khiến tổng chi phí thực tế không hề bằng 0."
          }
        ]
      },
      {
        id: "node_practice",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Trắc nghiệm 4 lựa chọn & Đúng - Sai",
        subtitle: "Rèn luyện phản xạ tính toán và nhận diện bẫy lãi suất",
        mcqQuestions: [
          {
            id: "mcq_i_1",
            question: "Bạn gửi tiết kiệm 2.000.000 đ vào ngân hàng với lãi suất 6%/năm. Nếu không rút cả gốc lẫn lãi trong 2 năm liên tiếp, tổng số tiền bạn nhận được sẽ:",
            options: [
              { id: "A", text: "Đúng 2.120.000 đ" },
              { id: "B", text: "Nhiều hơn 2.240.000 đ", isCorrect: true },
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
        id: "node_scenarios",
        type: "scenario",
        icon: "target",
        title: "Tình huống: Thực tiễn Trả góp & Sao kê",
        subtitle: "Xử lý tình huống tiêu dùng thông minh và phòng ngừa rủi ro",
        scenarios: [
          {
            id: "sc_i_1",
            title: "Tình huống 1: Mua xe máy trả góp qua công ty tài chính",
            prompt: "Chị Y muốn mua một chiếc xe máy 40 triệu theo hình thức trả góp. Sau khi chọn xe, chị thương lượng trả trước 40% (16 triệu), số tiền còn lại 60% (24 triệu) được làm thủ tục vay trả góp qua công ty tài chính liên kết trong 12 tháng. Em hãy nhận diện tên hình thức tín dụng này và chỉ ra nguồn trả nợ?",
            guide: "• Tên hình thức: Cho vay trả góp của công ty tài chính (thuộc nhóm Tín dụng tiêu dùng).\n• Nguồn trả nợ: Thu nhập hằng tháng/tiền lương của chị Y.\n• Lưu ý: Chị Y cần kiểm tra kỹ lãi suất thực tế và các khoản phí bảo hiểm khoản vay kèm theo trước khi ký hợp đồng."
          },
          {
            id: "sc_i_2",
            title: "Tình huống 2: Tận dụng kỳ miễn lãi 45 ngày của Thẻ tín dụng",
            prompt: "Anh A dùng thẻ tín dụng mua laptop 15 triệu tại siêu thị điện máy và được ngân hàng cho hưởng chu kỳ miễn lãi 45 ngày. Để được hưởng trọn vẹn mức lãi suất 0% thực sự và không bị phạt tiền, anh A bắt buộc phải thực hiện nghĩa vụ gì?",
            guide: "• Nghĩa vụ bắt buộc: Anh A phải hoàn trả đầy đủ 100% số tiền 15 triệu đồng cho ngân hàng trước ngày đến hạn thanh toán (Due Date) theo thông báo sao kê.\n• Hậu quả nếu chậm: Sẽ bị tính phí phạt trễ hạn và chịu lãi suất cao (25-35%/năm) tính từ ngày mua máy."
          },
          {
            id: "sc_i_3",
            title: "Tình huống 3: Nhận diện bẫy vay tiền qua app online",
            prompt: "Một sinh viên thấy quảng cáo vay tiền qua app với slogan: 'Chỉ mất 3.000 đ tiền lãi mỗi ngày cho khoản vay 1.000.000 đ, thủ tục chỉ cần CCCD'. Theo em sinh viên có nên vay không và lãi suất thực tế năm là bao nhiêu?",
            guide: "• Tính toán: 3.000 đ/ngày trên 1.000.000 đ tương đương 0.3%/ngày = 9%/tháng = 109.5%/năm!\n• Nhận định: Tuyệt đối KHÔNG NÊN VAY. Đây là hình thức tín dụng đen trá hình với lãi suất cắt cổ vượt xa quy định của pháp luật (tối đa 20%/năm theo Bộ luật Dân sự)."
          }
        ]
      }
    ]
  },
  {
    id: "module_inflation",
    index: "PHẦN 2",
    title: "LẠM PHÁT",
    badgeLabel: "PHẦN 2: LẠM PHÁT",
    color: "#F59E0B", // Vàng cam Canva
    lightBg: "#FEF3C7",
    border: "#FCD34D",
    accent: "#F59E0B",
    desc: "Khái niệm CPI, 3 loại hình lạm phát, nguyên nhân, hậu quả và vai trò điều hành của Nhà nước",
    nodes: [
      {
        id: "node_inf_theory_1",
        type: "theory",
        icon: "grad",
        title: "Kiến thức: Khái niệm Lạm phát & 3 Mức độ",
        subtitle: "Đo lường bằng CPI và phân loại theo tốc độ tăng giá",
        content: [
          {
            heading: "1. Khái niệm Lạm phát & Chỉ số CPI",
            text: "• Lạm phát: Là sự tăng mức giá chung các hàng hoá, dịch vụ của nền kinh tế (thường tính bằng chỉ số giá tiêu dùng CPI) một cách liên tục trong một thời gian nhất định.\n• Chỉ số giá tiêu dùng (CPI): Đo giá cả một số lượng lớn hàng hoá, dịch vụ thiết yếu (lương thực, thực phẩm, y tế, giáo dục, nhà ở, năng lượng,...) đối với mức tiêu dùng trung bình trong thời gian nhất định."
          },
          {
            heading: "2. Công thức tính tỉ lệ lạm phát",
            text: "Tỉ lệ lạm phát = [(CPI₁ - CPI₀) / CPI₀] × 100%\n(Trong đó: CPI₁ là chỉ số giá tiêu dùng thời điểm hiện tại; CPI₀ là chỉ số giá tiêu dùng ở thời điểm so sánh)."
          },
          {
            heading: "3. Ba mức độ lạm phát cơ bản",
            text: "• Lạm phát vừa phải: Mức tăng giá ở một con số hằng năm (0% – dưới 10%). Giá cả thay đổi chậm, kinh tế ổn định, kích thích sản xuất kinh doanh.\n• Lạm phát phi mã: Tăng giá ở hai con số trở lên hằng năm (10% – 1.000%), gây bất ổn nghiêm trọng, đồng tiền mất giá nhanh, lãi suất thực giảm, người dân tránh giữ tiền mặt.\n• Siêu lạm phát: Tốc độ tăng giá trên 1.000%, nền kinh tế rơi vào khủng hoảng trầm trọng."
          }
        ]
      },
      {
        id: "node_inf_theory_2",
        type: "theory",
        icon: "puzzle",
        title: "Kiến thức: Nguyên nhân, Hậu quả & Vai trò Nhà nước",
        subtitle: "Chi phí đẩy, cầu kéo, thừa tiền và chính sách kiềm chế",
        content: [
          {
            heading: "1. Ba nguyên nhân cơ bản dẫn đến lạm phát",
            text: "• Lạm phát do chi phí đẩy: Giá các yếu tố đầu vào sản xuất (xăng, dầu, điện, nguyên liệu,...) tăng cao làm chi phí sản xuất tăng, đẩy giá bán nhiều mặt hàng tăng vọt.\n• Lạm phát do cầu kéo: Có yếu tố thúc đẩy tổng cầu tăng mạnh trong khi tổng cung không đổi làm mức giá chung leo thang.\n• Phát hành thừa tiền: Lượng tiền phát hành vượt quá mức cần thiết, người giữ tiền sẵn sàng trả nhiều tiền hơn cho một đơn vị hàng hoá."
          },
          {
            heading: "2. Hậu quả của lạm phát",
            text: "• Đối với sản xuất: Chi phí đầu vào tăng làm giảm quy mô đầu tư, thu hẹp sản xuất, nguy cơ suy thoái và tăng thất nghiệp. Kích thích tâm lý đầu cơ, găm hàng tích trữ, tạo khan hiếm ảo.\n• Đối với đời sống: Chi phí sinh hoạt đắt đỏ, mức sống giảm, tiền tiết kiệm mất giá.\n• Tích cực: Ở mức lạm phát vừa phải (dưới 10%), lạm phát kích thích tiêu dùng và thúc đẩy sản xuất."
          },
          {
            heading: "3. Vai trò của Nhà nước trong kiểm soát lạm phát",
            text: "• Quốc hội quyết định chỉ tiêu lạm phát (CPI) hằng năm và giám sát chính sách tiền tệ.\n• Chính phủ & Ngân hàng Nhà nước áp dụng chính sách thắt chặt: Tăng lãi suất, giảm mức cung tiền, cắt giảm chi tiêu công (tạm dừng dự án chưa cấp thiết).\n• Thực hiện chính sách an sinh, hỗ trợ người khó khăn và tăng cường quản lý thị trường ngăn chặn găm hàng trục lợi."
          }
        ]
      },
      {
        id: "node_inf_practice",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Ngân hàng Bài tập SGK KT&PL 11",
        subtitle: "Hình thức 1: Trắc nghiệm 4 lựa chọn & Hình thức 2: Đúng - Sai",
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
        id: "node_inf_scenarios",
        type: "scenario",
        icon: "target",
        title: "Tình huống: Hình thức 3 - Trả lời ngắn & Nhận xét",
        subtitle: "Nhận xét việc làm các chủ thể và tác động chính sách kinh tế",
        scenarios: [
          {
            id: "sc_inf_1",
            title: "Nhóm 1: Nhận xét dự án đầu tư công của Tỉnh B",
            prompt: "Khi tình hình lạm phát trong nền kinh tế đang tăng cao, Tỉnh B quyết định bắt đầu triển khai thực hiện dự án xây dựng sân golf. Em hãy nhận xét việc làm này?",
            guide: "• Nhận xét (tr. 70 SGK): KHÔNG PHÙ HỢP.\n• Lý giải: Khi lạm phát tăng cao, Nhà nước và các địa phương cần thực hiện chính sách tài khóa thắt chặt, cắt giảm chi tiêu công và tạm dừng các dự án đầu tư chưa thực sự cấp bách nhằm kiềm chế tổng cầu."
          },
          {
            id: "sc_inf_2",
            title: "Nhóm 2: Nhận xét chính sách lương của Doanh nghiệp X",
            prompt: "Trong bối cảnh lạm phát tăng cao làm chi phí sinh hoạt đắt đỏ, Doanh nghiệp X xem xét tăng lương cho cán bộ công nhân viên. Em hãy nhận xét việc làm này?",
            guide: "• Nhận xét (tr. 70 SGK): HỢP LÝ.\n• Lý giải: Khi lạm phát cao làm đồng tiền mất giá và mức sống sụt giảm, việc tăng lương thể hiện trách nhiệm xã hội, giúp người lao động vượt qua khó khăn và duy trì năng suất làm việc."
          },
          {
            id: "sc_inf_3",
            title: "Nhóm 3: Nhận diện hành vi của cửa hàng bán xăng dầu",
            prompt: "Khi có thông tin giá xăng sắp tăng do lạm phát, một số cửa hàng kinh doanh xăng dầu bán cầm chừng hoặc treo biển 'hết xăng' chờ tăng giá. Em hãy nhận xét việc làm này?",
            guide: "• Nhận xét (tr. 70 SGK): Đây là hành vi ĐẦU CƠ TRỤC LỢI, vi phạm pháp luật.\n• Lý giải: Hành vi găm hàng gây ra sự khan hiếm ảo, làm rối loạn cung - cầu trên thị trường và tiếp tục đẩy áp lực lạm phát lên cao."
          },
          {
            id: "sc_inf_4",
            title: "Nhóm 4: Lựa chọn tài chính của cá nhân (Chị M bán vàng gửi tiết kiệm)",
            prompt: "Khi lạm phát trong nền kinh tế đang tăng rất cao, chị M quyết định bán toàn bộ số vàng tích lũy để lấy tiền gửi tiết kiệm ngân hàng. Việc làm này có phù hợp không?",
            guide: "• Nhận xét (tr. 70 SGK): KHÔNG PHÙ HỢP.\n• Lý giải: Khi lạm phát cao, đồng tiền mất giá nhanh chóng, lãi suất thực tế có thể âm (Lãi suất gửi < Tỷ lệ lạm phát). Vàng là tài sản trú ẩn an toàn, bán vàng lấy tiền gửi tiết kiệm sẽ làm sụt giảm giá trị tài sản thực của chị M."
          },
          {
            id: "sc_inf_5",
            title: "Nhóm 5: Hoạt động xuất khẩu và giá xăng dầu tăng",
            prompt: "Em hãy cho biết vì sao hoạt động xuất khẩu tăng mạnh hoặc giá xăng dầu thế giới tăng cao lại có thể gây ra lạm phát trong nước?",
            guide: "• Xuất khẩu tăng mạnh: Làm tăng mạnh nhu cầu hàng hoá trên thị trường, nếu tổng cung không đáp ứng kịp sẽ gây mất cân đối cung – cầu, đẩy giá cả tăng (lạm phát cầu kéo).\n• Giá xăng tăng cao: Xăng là yếu tố đầu vào thiết yếu của sản xuất và vận chuyển, làm tăng chi phí toàn diện (lạm phát chi phí đẩy)."
          }
        ]
      }
    ]
  },
  {
    id: "module_credit",
    index: "PHẦN 3",
    title: "TÍN DỤNG",
    badgeLabel: "PHẦN 3: TÍN DỤNG",
    color: "#E11D48", // Đỏ cam
    lightBg: "#FFE4E6",
    border: "#FDA4AF",
    accent: "#E11D48",
    desc: "4 hình thức tín dụng: Ngân hàng, Thương mại, Tiêu dùng và Tín dụng Nhà nước (SGK KT&PL 10)",
    nodes: [
      {
        id: "node_cr_theory_1",
        type: "theory",
        icon: "grad",
        title: "Kiến thức: 4 Hình thức Tín dụng phổ biến",
        subtitle: "Tín dụng ngân hàng, thương mại, tiêu dùng và nhà nước",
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
        id: "node_cr_practice",
        type: "practice",
        icon: "lightning",
        title: "Luyện tập: Phân biệt các hình thức tín dụng",
        subtitle: "Củng cố nhận diện các loại hình tín dụng và tính pháp lý",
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
          }
        ],
        tfQuestions: [
          {
            id: "tf_cr_1",
            statement: "Hoạt động cho vay học sinh, sinh viên có hoàn cảnh khó khăn của Ngân hàng Chính sách xã hội mang mục đích kinh doanh tìm kiếm lợi nhuận.",
            answer: false,
            explanation: "Không tán thành (Sai). Tín dụng nhà nước qua Ngân hàng Chính sách xã hội hoạt động hoàn toàn phi lợi nhuận nhằm thực hiện an sinh xã hội."
          }
        ]
      }
    ]
  }
];

export default function LearningRoadmap({ onAsk, T, userName = "Phát Nguyễn Tấn" }) {
  const [selectedModuleId, setSelectedModuleId] = useState("module_inflation"); // Mặc định mở bài Lạm phát theo Canva
  const [activeSession, setActiveSession] = useState(null); // Node đang mở: { module, node, subStep, answers }
  
  // Tiến độ lưu trữ
  const [completedNodes, setCompletedNodes] = useState(() => {
    try {
      const saved = localStorage.getItem("loc_roadmap_completed");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const currentModule = useMemo(() => {
    return ROADMAP_MODULES.find((m) => m.id === selectedModuleId) || ROADMAP_MODULES[1];
  }, [selectedModuleId]);

  const markNodeComplete = (nodeId) => {
    const next = { ...completedNodes, [nodeId]: true };
    setCompletedNodes(next);
    try {
      localStorage.setItem("loc_roadmap_completed", JSON.stringify(next));
    } catch {}
  };

  const currentDateVN = useMemo(() => {
    const now = new Date();
    const days = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
    return `${days[now.getDay()]}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}`;
  }, []);

  return (
    <div style={{ paddingBottom: 30 }}>
      {/* ── THANH CHỌN MÀU SẮC CHỦ ĐẠO & CHỦ ĐỀ (TOP PILLS THEO CANVA) ── */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: T?.inkSoft || "#64748B", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
          <Sparkles size={13} color={currentModule.color} />
          Màu sắc chủ đạo & Chủ đề học tập
        </div>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {ROADMAP_MODULES.map((m) => {
            const active = m.id === selectedModuleId;
            return (
              <button
                key={m.id}
                onClick={() => setSelectedModuleId(m.id)}
                style={{
                  flexShrink: 0,
                  padding: "9px 16px",
                  borderRadius: 999,
                  border: active ? `2px solid ${m.color}` : "1.5px solid #E2E8F0",
                  background: active ? m.color : "#FFFFFF",
                  color: active ? "#FFFFFF" : "#475569",
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: "pointer",
                  boxShadow: active ? `0 4px 12px ${m.color}35` : "0 1px 3px rgba(0,0,0,0.04)",
                  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>{m.badgeLabel}</span>
                {active && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#FFFFFF" }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── PHẦN CHÚ THÍCH BIỂU TƯỢNG (THEO CANVA) ── */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "12px 16px",
          marginBottom: 20,
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase", marginBottom: 10 }}>
          Chú thích lộ trình học tập:
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: currentModule.lightBg, display: "flex", alignItems: "center", justifyContent: "center", border: `1.5px solid ${currentModule.border}` }}>
              <GraduationCap size={16} color={currentModule.color} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#1E293B" }}>Kiến thức</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: currentModule.lightBg, display: "flex", alignItems: "center", justifyContent: "center", border: `1.5px solid ${currentModule.border}` }}>
              <Puzzle size={16} color={currentModule.color} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#1E293B" }}>Kiến thức</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: currentModule.lightBg, display: "flex", alignItems: "center", justifyContent: "center", border: `1.5px solid ${currentModule.border}` }}>
              <Zap size={16} color={currentModule.color} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#1E293B" }}>Luyện tập</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: currentModule.lightBg, display: "flex", alignItems: "center", justifyContent: "center", border: `1.5px solid ${currentModule.border}` }}>
              <Target size={16} color={currentModule.color} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#1E293B" }}>Tình huống</span>
          </div>
        </div>
      </div>

      {/* ── KHU VỰC LỘ TRÌNH DỌC PHONG CÁCH DUOLINGO ── */}
      <div
        style={{
          background: `linear-gradient(180deg, ${currentModule.lightBg} 0%, #FFFFFF 100%)`,
          borderRadius: 24,
          border: `2px solid ${currentModule.border}`,
          padding: "24px 16px 36px 16px",
          position: "relative",
          overflow: "hidden",
          boxShadow: "0 8px 24px rgba(0,0,0,0.05)",
        }}
      >
        {/* Banner tiêu đề lộ trình */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              display: "inline-block",
              padding: "6px 20px",
              borderRadius: 999,
              background: currentModule.color,
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: 13,
              letterSpacing: "0.04em",
              boxShadow: `0 4px 14px ${currentModule.color}40`,
            }}
          >
            {currentModule.badgeLabel}
          </div>
          <p style={{ fontSize: 12, color: "#64748B", marginTop: 8, maxWidth: 360, margin: "8px auto 0" }}>
            {currentModule.desc}
          </p>
        </div>

        {/* Các Node dọc uốn lượn */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 32, position: "relative" }}>
          {currentModule.nodes.map((node, index) => {
            const isCompleted = !!completedNodes[node.id];
            // Tính toán độ lệch trái/phải zíc-zắc: 0, 40, -40, 20
            const xOffsets = [0, 46, -46, 24];
            const xOffset = xOffsets[index % xOffsets.length];

            const NodeIcon = node.icon === "grad" ? GraduationCap : node.icon === "puzzle" ? Puzzle : node.icon === "lightning" ? Zap : Target;

            return (
              <div
                key={node.id}
                style={{
                  transform: `translateX(${xOffset}px)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  position: "relative",
                  zIndex: 2,
                }}
              >
                {/* Nút tròn Duolingo 3D */}
                <button
                  onClick={() => setActiveSession({ module: currentModule, node, subStep: 0, currentIdx: 0, userAnswers: {} })}
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: "50%",
                    border: `3px solid ${isCompleted ? "#10B981" : currentModule.color}`,
                    background: isCompleted ? "#10B981" : currentModule.color,
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: isCompleted
                      ? "0 6px 0 #059669, 0 10px 20px rgba(16, 185, 129, 0.35)"
                      : `0 6px 0 ${currentModule.color}cc, 0 10px 20px ${currentModule.color}40`,
                    transition: "all 0.15s ease",
                    position: "relative",
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = "translateY(4px)";
                    e.currentTarget.style.boxShadow = isCompleted
                      ? "0 2px 0 #059669"
                      : `0 2px 0 ${currentModule.color}cc`;
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = "translateY(0px)";
                    e.currentTarget.style.boxShadow = isCompleted
                      ? "0 6px 0 #059669, 0 10px 20px rgba(16, 185, 129, 0.35)"
                      : `0 6px 0 ${currentModule.color}cc, 0 10px 20px ${currentModule.color}40`;
                  }}
                >
                  {isCompleted ? <Check size={32} strokeWidth={3} /> : <NodeIcon size={32} strokeWidth={2.2} />}
                </button>

                {/* Nhãn node bên dưới */}
                <div
                  style={{
                    marginTop: 8,
                    background: "#FFFFFF",
                    padding: "4px 12px",
                    borderRadius: 999,
                    border: "1px solid #E2E8F0",
                    fontSize: 11,
                    fontWeight: 700,
                    color: isCompleted ? "#047857" : "#334155",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                    textAlign: "center",
                    maxWidth: 160,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {node.title.replace("Kiến thức: ", "").replace("Luyện tập: ", "").replace("Tình huống: ", "")}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── MODAL CHI TIẾT MÀN HÌNH HỌC TẬP (MÔ PHỎNG HÀNG DƯỚI CỦA CANVA) ── */}
      {activeSession && (
        <InteractiveLearningModal
          session={activeSession}
          onClose={() => setActiveSession(null)}
          onCompleteNode={(nodeId) => {
            markNodeComplete(nodeId);
          }}
          onAsk={onAsk}
          currentDateVN={currentDateVN}
          userName={userName}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: MÀN HÌNH HỌC TẬP TƯƠNG TÁC (CHUẨN FORM VÀ BỐ CỤC CANVA)
// ─────────────────────────────────────────────────────────────────────────────
function InteractiveLearningModal({ session, onClose, onCompleteNode, onAsk, currentDateVN, userName }) {
  const { module, node } = session;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userSelected, setUserSelected] = useState(null); // Cho trắc nghiệm hoặc Đúng/Sai
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [scenarioAnswer, setScenarioAnswer] = useState("");
  const [showScenarioGuide, setShowScenarioGuide] = useState(false);
  const [practiceMode, setPracticeMode] = useState("mcq"); // "mcq" | "tf"

  // Màu chủ đạo lấy theo module
  const themeColor = module.color;

  // Tính toán tổng số bước
  const totalQuestions = useMemo(() => {
    if (node.type === "theory") return node.content.length;
    if (node.type === "practice") {
      return practiceMode === "mcq" ? node.mcqQuestions.length : node.tfQuestions.length;
    }
    if (node.type === "scenario") return node.scenarios.length;
    return 1;
  }, [node, practiceMode]);

  const progressPercent = Math.min(100, Math.round(((currentIdx + 1) / totalQuestions) * 100));

  // Reset khi đổi câu hỏi
  const handleNext = () => {
    if (currentIdx + 1 < totalQuestions) {
      setCurrentIdx(currentIdx + 1);
      setUserSelected(null);
      setIsAnswerSubmitted(false);
      setScenarioAnswer("");
      setShowScenarioGuide(false);
    } else {
      // Đã xong phần này
      if (node.type === "practice" && practiceMode === "mcq" && node.tfQuestions?.length) {
        // Chuyển sang Đúng - Sai
        setPracticeMode("tf");
        setCurrentIdx(0);
        setUserSelected(null);
        setIsAnswerSubmitted(false);
      } else {
        // Hoàn thành toàn bộ node!
        onCompleteNode(node.id);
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
        backdropFilter: "blur(6px)",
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
          backgroundColor: "#F1EEE3", // Màu nền giấy đặc trưng Canva
          borderRadius: 24,
          border: "2px solid #D9D3C1",
          boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* ── HEADER THANH THÔNG TIN (CANVA EXACT LAYOUT) ── */}
        <div style={{ padding: "16px 20px 12px", borderBottom: "1px solid #DAD5C4", background: "#FAF8F2" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#1E293B" }}>
                Xin chào, {userName}
              </div>
              <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>
                {currentDateVN}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {/* Avatar tròn cam */}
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
                  boxShadow: `0 2px 6px ${themeColor}50`,
                }}
              >
                {userName.charAt(0)}
              </div>

              {/* Nút X thoát */}
              <button
                onClick={onClose}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: themeColor,
                  padding: 4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={22} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Thanh tiến độ cam / chủ đề */}
          <div style={{ width: "100%", height: 8, backgroundColor: "#E2E8F0", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                backgroundColor: themeColor,
                borderRadius: 999,
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>

        {/* ── BODY NỘI DUNG MÀN HÌNH (SCROLLABLE) ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>
          {/* Subtitle dạng badge */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: themeColor,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              {node.type === "theory" && "Màn hình: Kiến thức"}
              {node.type === "practice" && (practiceMode === "mcq" ? "Hình thức 1: Trắc nghiệm 4 lựa chọn" : "Hình thức 2: Đúng- Sai")}
              {node.type === "scenario" && "Hình thức 3: Trả lời ngắn"}
            </span>

            <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8" }}>
              {currentIdx + 1} / {totalQuestions}
            </span>
          </div>

          {/* ────────────────── 1. MÀN HÌNH KIẾN THỨC ────────────────── */}
          {node.type === "theory" && (
            <div>
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: 16,
                  padding: "16px 18px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                  marginBottom: 16,
                }}
              >
                <h4 style={{ fontSize: 15, fontWeight: 800, color: "#0F172A", margin: "0 0 10px 0" }}>
                  {node.content[currentIdx].heading}
                </h4>
                <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.65, whiteSpace: "pre-line" }}>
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
                  border: "1px solid #E2E8F0",
                  borderRadius: 16,
                  padding: "16px 18px",
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: "#0F172A",
                  lineHeight: 1.5,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  marginBottom: 16,
                }}
              >
                {node.mcqQuestions[currentIdx].question}
              </div>

              {/* 4 Lựa chọn dạng thẻ trắng bo tròn theo Canva */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {node.mcqQuestions[currentIdx].options.map((opt) => {
                  const isSelected = userSelected === opt.id;
                  let bg = "#FFFFFF";
                  let border = "1.5px solid #E2E8F0";
                  let color = "#1E293B";

                  if (isSelected) {
                    bg = `${themeColor}15`;
                    border = `2px solid ${themeColor}`;
                    color = themeColor;
                  }

                  if (isAnswerSubmitted) {
                    if (opt.isCorrect) {
                      bg = "#ECFDF5";
                      border = "2px solid #10B981";
                      color = "#047857";
                    } else if (isSelected && !opt.isCorrect) {
                      bg = "#FEF2F2";
                      border = "2px solid #EF4444";
                      color = "#B91C1C";
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      disabled={isAnswerSubmitted}
                      onClick={() => setUserSelected(opt.id)}
                      style={{
                        padding: "13px 16px",
                        borderRadius: 14,
                        border,
                        background: bg,
                        color,
                        textAlign: "left",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: isAnswerSubmitted ? "default" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          background: isSelected ? themeColor : "#F1F5F9",
                          color: isSelected ? "#FFFFFF" : "#64748B",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 11,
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

              {/* Phần giải thích chi tiết sau khi nộp */}
              {isAnswerSubmitted && (
                <div
                  style={{
                    marginTop: 14,
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12,
                    color: "#334155",
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "block", marginBottom: 3 }}>
                    💡 Gợi ý giải thích từ SGK:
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
                  border: "1px solid #E2E8F0",
                  borderRadius: 16,
                  padding: "16px 18px",
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: "#0F172A",
                  lineHeight: 1.5,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  marginBottom: 20,
                }}
              >
                {node.tfQuestions[currentIdx].statement}
              </div>

              {/* Hai nút to tướng: Tán thành (✔️) và Không tán thành (❌) theo Canva */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <button
                  disabled={isAnswerSubmitted}
                  onClick={() => setUserSelected(true)}
                  style={{
                    padding: "18px 12px",
                    borderRadius: 16,
                    border: userSelected === true ? "3px solid #16A34A" : "2px solid #BBF7D0",
                    background: userSelected === true ? "#DCFCE7" : "#FFFFFF",
                    cursor: isAnswerSubmitted ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    boxShadow: "0 4px 12px rgba(34, 197, 94, 0.12)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <CheckCircle2 size={38} color="#16A34A" strokeWidth={2.5} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#15803D" }}>Tán thành (ĐÚNG)</span>
                </button>

                <button
                  disabled={isAnswerSubmitted}
                  onClick={() => setUserSelected(false)}
                  style={{
                    padding: "18px 12px",
                    borderRadius: 16,
                    border: userSelected === false ? "3px solid #DC2626" : "2px solid #FECACA",
                    background: userSelected === false ? "#FEE2E2" : "#FFFFFF",
                    cursor: isAnswerSubmitted ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    boxShadow: "0 4px 12px rgba(239, 68, 68, 0.12)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <XCircle size={38} color="#DC2626" strokeWidth={2.5} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#B91C1C" }}>Không tán thành (SAI)</span>
                </button>
              </div>

              {/* Giải thích Đúng/Sai */}
              {isAnswerSubmitted && (
                <div
                  style={{
                    marginTop: 16,
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12,
                    color: "#334155",
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "block", marginBottom: 3 }}>
                    💡 Phân tích từ SGK (tr. 69):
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
                  border: "1px solid #E2E8F0",
                  borderRadius: 16,
                  padding: "16px 18px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  marginBottom: 14,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: themeColor, textTransform: "uppercase", marginBottom: 6 }}>
                  {node.scenarios[currentIdx].title}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0F172A", lineHeight: 1.5 }}>
                  {node.scenarios[currentIdx].prompt}
                </div>
              </div>

              {/* Khung nhập câu trả lời theo Canva */}
              <div style={{ marginBottom: 12 }}>
                <textarea
                  value={scenarioAnswer}
                  onChange={(e) => setScenarioAnswer(e.target.value)}
                  placeholder="Nhập câu trả lời của em tại đây..."
                  rows={4}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "12px 14px",
                    borderRadius: 14,
                    border: "1.5px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: 13,
                    fontFamily: "inherit",
                    color: "#1E293B",
                    resize: "none",
                    outline: "none",
                  }}
                />
              </div>

              {/* Nút xem gợi ý sư phạm */}
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowScenarioGuide(!showScenarioGuide)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: "1px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: "#475569",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <BookOpen size={13} />
                  {showScenarioGuide ? "Ẩn gợi ý SGK" : "Xem nhận xét chuẩn SGK"}
                </button>

                {onAsk && (
                  <button
                    type="button"
                    onClick={() => {
                      onAsk(`Tuấn ơi, hãy nhận xét giúp mình câu trả lời này cho tình huống: "${node.scenarios[currentIdx].prompt}". Câu trả lời của mình là: "${scenarioAnswer || 'Mình chưa rõ cách trả lời, nhờ Tuấn gợi mở giúp'}"`);
                      onClose();
                    }}
                    style={{
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: themeColor,
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: "#FFFFFF",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <MessageCircle size={13} />
                    Hỏi Trợ lý AI Tuấn
                  </button>
                )}
              </div>

              {showScenarioGuide && (
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "#F8FAFC",
                    borderLeft: `4px solid ${themeColor}`,
                    fontSize: 12,
                    color: "#334155",
                    lineHeight: 1.55,
                    whiteSpace: "pre-line",
                  }}
                >
                  <strong style={{ color: "#0F172A", display: "block", marginBottom: 3 }}>
                    📖 Nhận xét chuẩn sư phạm (tr. 69-70):
                  </strong>
                  {node.scenarios[currentIdx].guide}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── FOOTER: NÚT TIẾP TỤC ĐẶC TRƯNG MÀU CAM THEO CANVA ── */}
        <div style={{ padding: "14px 20px 18px", borderTop: "1px solid #DAD5C4", background: "#FAF8F2" }}>
          {node.type === "practice" && !isAnswerSubmitted ? (
            <button
              disabled={userSelected === null}
              onClick={() => setIsAnswerSubmitted(true)}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: 14,
                border: "none",
                background: userSelected !== null ? themeColor : "#CBD5E1",
                color: "#FFFFFF",
                fontSize: 14,
                fontWeight: 800,
                cursor: userSelected !== null ? "pointer" : "not-allowed",
                boxShadow: userSelected !== null ? `0 4px 14px ${themeColor}50` : "none",
                transition: "all 0.15s ease",
              }}
            >
              Kiểm tra câu trả lời
            </button>
          ) : (
            <button
              onClick={handleNext}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: 14,
                border: "none",
                background: themeColor,
                color: "#FFFFFF",
                fontSize: 14,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: `0 4px 14px ${themeColor}50`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <span>Tiếp tục</span>
              <ChevronRight size={18} strokeWidth={2.8} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
