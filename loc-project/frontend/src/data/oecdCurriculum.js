// Lộ trình 7 chủ đề kiến thức tài chính chuẩn OECD/INFE cho sinh viên EduFin
// Không sử dụng điểm XP, level hay huy hiệu gamification — chỉ theo dõi tiến độ % (X/7 chủ đề).

export const OECD_TOPICS = [
  {
    id: 1,
    key: "time_value_of_money",
    indexLabel: "Chủ đề 1",
    title: "Giá trị thời gian của tiền",
    englishTitle: "Time value of money",
    shortTag: "OECD/INFE · Nền tảng",
    iconSymbol: "⏳",
    desc: "Hiểu vì sao 1 đồng hôm nay có giá trị hơn 1 đồng trong tương lai và cách tránh để tiền ngủ yên mất sức mua.",
    theory: [
      {
        heading: "1. Vì sao tiền có giá trị theo thời gian?",
        text: "Cùng một số tiền 1.000.000 đ, nhận được HÔM NAY luôn giá trị hơn nhận được sau 1 năm vì 2 lý do:\n• Cơ hội sinh lời: Tiền có sẵn hôm nay có thể gửi tiết kiệm, đầu tư hoặc phục vụ học tập để tạo ra thu nhập tăng thêm.\n• Sức mua suy giảm: Theo thời gian, giá cả hàng hóa thường tăng (lạm phát), khiến cùng một số tiền mua được ít hàng hơn trước.",
      },
      {
        heading: "2. Chi phí cơ hội của tiền 'nằm yên'",
        text: "Nếu khoản thu nhập lớn (ví dụ trợ cấp, học bổng, lương làm thêm) nằm yên trong ví hoặc tài khoản thanh toán 0% lãi suất quá lâu:\n• Tiền không tạo thêm tiền lãi (lãi suất danh nghĩa ~ 0%).\n• Nguy cơ bị 'tiêu vặt' hoặc trượt vào chi tiêu cảm tính tăng cao.\n• Áp dụng nguyên tắc 'Trả cho mình trước' ngay khi nhận thu nhập giúp giữ lại giá trị cho mục tiêu trung hạn.",
      },
      {
        heading: "3. Ứng dụng với Quỹ mục tiêu Trung hạn (> 180 ngày)",
        text: "Với các mục tiêu trên 6 tháng (mua laptop, học phí kỳ tới, quỹ dự phòng dài hơn), bạn nên tách riêng khoản tiền sớm vào Hũ tiết kiệm hoặc kênh gửi có kỳ hạn phù hợp để đồng tiền làm việc thay vì để chung với tiền tiêu vặt hằng ngày.",
      },
    ],
    mcqQuestions: [
      {
        id: "t1_mcq_1",
        question: "Vì sao 1.000.000 đ hôm nay có giá trị kinh tế cao hơn 1.000.000 đ nhận được sau 1 năm?",
        options: [
          { id: "A", text: "Vì tiền hôm nay có thể sinh lời ngay và chưa bị hao hụt sức mua bởi lạm phát", isCorrect: true },
          { id: "B", text: "Vì tờ tiền mới in hôm nay đẹp hơn tờ tiền năm sau" },
          { id: "C", text: "Vì ngân hàng không cho nhận tiền sau 1 năm" },
          { id: "D", text: "Không có sự khác biệt nào về giá trị" },
        ],
        explanation: "Chính xác! Tiền có giá trị thời gian nhờ khả năng sinh lời (lãi suất/đầu tư) và ảnh hưởng của lạm phát làm giảm sức mua theo thời gian.",
      },
      {
        id: "t1_mcq_2",
        question: "Sinh viên vừa nhận 2.000.000 đ tiền làm thêm nhưng để yên trong tài khoản chi tiêu suốt nhiều ngày mà chưa tách vào Hũ tiết kiệm. Rủi ro lớn nhất là gì?",
        options: [
          { id: "A", text: "Vừa mất cơ hội sinh lời, vừa dễ bị chi tiêu cảm tính ăn mòn", isCorrect: true },
          { id: "B", text: "Tài khoản tự động nhân đôi số dư" },
          { id: "C", text: "Ngân hàng khóa tài khoản ngay lập tức" },
          { id: "D", text: "Tiền mặt tự tăng giá trị theo thời gian" },
        ],
        explanation: "Đúng! Tiền nằm yên không sinh lời sẽ mất chi phí cơ hội và rất dễ bị tiêu lạm nếu không tách riêng theo quy tắc Trả cho mình trước.",
      },
    ],
    tfQuestions: [
      {
        id: "t1_tf_1",
        statement: "Để toàn bộ tiền nhàn rỗi trong tài khoản thanh toán không kỳ hạn nhiều tháng liên tiếp vẫn giúp bảo toàn 100% sức mua trước lạm phát.",
        answer: false,
        explanation: "Sai. Tài khoản thanh toán thường có lãi suất gần như 0% (0,1% - 0,5%/năm), thấp hơn nhiều so với tỷ lệ lạm phát nên sức mua thực tế sẽ giảm dần.",
      },
      {
        id: "t1_tf_2",
        statement: "Trích tiết kiệm ngay lúc vừa nhận thu nhập giúp tận dụng giá trị thời gian của tiền tốt hơn việc chờ cuối tháng còn dư mới tiết kiệm.",
        answer: true,
        explanation: "Đúng! Cất tiền sớm giúp tiền bắt đầu tích lũy/sinh lời ngay và bảo vệ mục tiêu trung hạn khỏi chi tiêu phát sinh.",
      },
    ],
    scenarios: [
      {
        id: "t1_sc_1",
        tag: "Thực tế sinh viên",
        title: "Nhận học bổng hoặc trợ cấp 3.000.000 đ đầu tháng",
        prompt: "Bạn vừa nhận 3.000.000 đ đầu tháng nhưng định để chung tất cả vào ví chi tiêu vì nghĩ 'cuối tháng còn bao nhiêu thì tiết kiệm'. Theo nguyên tắc Giá trị thời gian của tiền, cách này có hạn chế gì và nên làm gì?",
        quickChips: ["Trích ngay khi nhận thu", "Tách vào Quỹ mục tiêu", "Tránh mất sức mua"],
        guide: "• Hạn chế: Tiền để chung dễ bị tiêu vượt kế hoạch và không sinh lời trong suốt tháng.\n• Cách tối ưu: Tách ngay 15–20% vào Hũ tiết kiệm / Quỹ mục tiêu ngay ngày nhận tiền.",
      },
    ],
  },
  {
    id: 2,
    key: "simple_interest",
    indexLabel: "Chủ đề 2",
    title: "Lãi suất và lãi đơn",
    englishTitle: "Interest / Simple interest",
    shortTag: "OECD/INFE · Tín dụng & Vay",
    iconSymbol: "🪙",
    desc: "Phân biệt lãi đơn và lãi thực tế khi vay mượn, mua trả góp, ví trả sau và kiểm tra các khoản phí ẩn.",
    theory: [
      {
        heading: "1. Khái niệm Lãi suất & Công thức Lãi đơn",
        text: "Lãi suất là tỷ lệ phần trăm tiền lãi người vay trả cho người cho vay trên số tiền gốc trong một kỳ hạn.\n• Công thức Lãi đơn: Tiền lãi = Tiền gốc × Lãi suất/kỳ × Số kỳ.\n• Đặc điểm: Tiền lãi chỉ tính trên số tiền gốc ban đầu, không cộng dồn vào gốc.",
      },
      {
        heading: "2. Dư nợ gốc ban đầu vs Dư nợ giảm dần khi trả góp",
        text: "• Trả góp theo dư nợ gốc ban đầu: Dù bạn đã trả bớt gốc mỗi tháng, tiền lãi vẫn tính trên 100% gốc ban đầu. Ví dụ: lãi phẳng 1%/tháng thực chất tương đương ~18%–22%/năm trên số nợ thực tế còn lại.\n• Trả góp theo dư nợ giảm dần: Tiền lãi mỗi tháng giảm theo phần gốc còn lại, tổng lãi phải trả thấp hơn.",
      },
      {
        heading: "3. Cảnh báo phí ẩn ở 'Trả góp 0%' & Ví trả sau",
        text: "Nhiều gói vay/mua trước trả sau quảng cáo 0% lãi suất nhưng thu phí chuyển đổi (2–5%), phí quản lý tài khoản hoặc phạt trễ hạn rất cao. Sinh viên cần quy đổi tổng chi phí thực trả (gốc + mọi loại phí) trước khi đồng ý.",
      },
    ],
    mcqQuestions: [
      {
        id: "t2_mcq_1",
        question: "Vay 6.000.000 đ trong 6 tháng với lãi đơn 1,5%/tháng tính trên gốc ban đầu. Tổng tiền lãi phải trả sau 6 tháng là bao nhiêu?",
        options: [
          { id: "A", text: "540.000 đ", isCorrect: true },
          { id: "B", text: "90.000 đ" },
          { id: "C", text: "360.000 đ" },
          { id: "D", text: "600.000 đ" },
        ],
        explanation: "Chính xác! Lãi đơn = 6.000.000 × 1,5% × 6 = 90.000 × 6 = 540.000 đ.",
      },
      {
        id: "t2_mcq_2",
        question: "Khi mua điện thoại với quảng cáo 'Trả góp 0% lãi suất', khoản chi phí ẩn nào thường làm tổng tiền phải trả cao hơn giá niêm yết?",
        options: [
          { id: "A", text: "Phí chuyển đổi kỳ hạn và phí bảo hiểm khoản vay", isCorrect: true },
          { id: "B", text: "Chắc chắn không bao giờ có bất kỳ khoản phí nào" },
          { id: "C", text: "Tiền thưởng hoàn lại hằng tháng" },
          { id: "D", text: "Thuế thu nhập cá nhân của cửa hàng" },
        ],
        explanation: "Đúng! Phí chuyển đổi (2–5%) hoặc phí bảo hiểm/dịch vụ kèm theo là chi phí thực tế dù lãi suất ghi 0%.",
      },
    ],
    tfQuestions: [
      {
        id: "t2_tf_1",
        statement: "Nếu chỉ thanh toán 'Số tiền tối thiểu' (5%) trên sao kê thẻ tín dụng hoặc ví trả sau, phần dư nợ còn lại vẫn được miễn lãi hoàn toàn.",
        answer: false,
        explanation: "Sai. Nếu không thanh toán 100% dư nợ đúng hạn, lãi suất rất cao (20%–35%/năm) sẽ được tính trên dư nợ còn lại hoặc toàn bộ giao dịch tùy điều khoản.",
      },
      {
        id: "t2_tf_2",
        statement: "Với cùng mức lãi suất công bố 1%/tháng, vay trả góp theo dư nợ giảm dần tốn ít tiền lãi hơn so với tính lãi cố định trên dư nợ gốc ban đầu.",
        answer: true,
        explanation: "Đúng! Vì gốc giảm dần qua từng tháng nên phần lãi tính trên dư nợ thực tế cũng giảm theo.",
      },
    ],
    scenarios: [
      {
        id: "t2_sc_1",
        tag: "Trả góp & Vay mượn",
        title: "So sánh mua tiền mặt vs Trả góp có phí chuyển đổi",
        prompt: "Một sinh viên mua tai nghe 2.000.000 đ qua ví trả sau '0% lãi' trong 6 tháng nhưng mất phí chuyển đổi 4% (80.000 đ) và phí thu hộ 12.000 đ/tháng. Tổng chi phí tăng thêm là bao nhiêu phần trăm so với giá gốc?",
        quickChips: ["Tính tổng phí 152.000 đ", "Chi phí tăng ~7,6%", "Cân nhắc trả thẳng"],
        guide: "• Tổng phí ẩn = 80.000 + (12.000 × 6) = 152.000 đ.\n• Tỷ lệ đội giá = 152.000 / 2.000.000 = 7,6% chỉ trong 6 tháng — không hề 'miễn phí' như quảng cáo.",
      },
    ],
  },
  {
    id: 3,
    key: "compound_interest",
    indexLabel: "Chủ đề 3",
    title: "Lãi kép",
    englishTitle: "Compound interest",
    shortTag: "OECD/INFE · Tích lũy",
    iconSymbol: "🌱",
    desc: "Khám phá sức mạnh 'lãi mẹ đẻ lãi con' khi tái tích lũy đều đặn và mặt trái của lãi kép khi nợ xấu kéo dài.",
    theory: [
      {
        heading: "1. Bản chất của Lãi kép ('Lãi mẹ đẻ lãi con')",
        text: "Khác với lãi đơn, ở lãi kép, tiền lãi của kỳ trước được nhập vào vốn gốc để sinh lãi cho kỳ tiếp theo.\n• Công thức: A = P × (1 + r)^n\n(P: gốc ban đầu, r: lãi suất mỗi kỳ, n: số kỳ tích lũy).",
      },
      {
        heading: "2. Tái tích lũy đều đặn — Đòn bẩy lớn nhất của sinh viên",
        text: "Bạn không cần vốn hàng chục triệu mới tận dụng được lãi kép. Nếu đều đặn cất 300.000 đ – 500.000 đ/tháng (hoặc gom phần tiền thừa từ nhóm Mong muốn) vào Quỹ trung hạn sinh lời 6%/năm, phần lãi gộp hàng tháng sẽ tăng tốc đáng kể sau 1–3 năm.",
      },
      {
        heading: "3. Lãi kép ngược — Cái giá của thói quen chi nhỏ lặp lại",
        text: "Ngược lại, nếu những khoản chi nhóm Mong muốn lặp đi lặp lại mỗi tuần (trà sữa, đồ ăn vặt) không được kiểm soát hoặc chuyển sang nợ thẻ, bạn vừa mất khoản gốc đó vừa mất toàn bộ phần lãi kép lẽ ra khoản tiền ấy có thể tạo ra.",
      },
    ],
    mcqQuestions: [
      {
        id: "t3_mcq_1",
        question: "Bạn gửi tiết kiệm 2.000.000 đ với lãi suất 6%/năm và nhập lãi vào gốc trong 2 năm liên tiếp. Tổng số tiền nhận được cuối năm 2 là bao nhiêu?",
        options: [
          { id: "A", text: "2.240.000 đ (lãi đơn)" },
          { id: "B", text: "2.247.200 đ (lãi kép)", isCorrect: true },
          { id: "C", text: "2.120.000 đ" },
          { id: "D", text: "2.300.000 đ" },
        ],
        explanation: "Chính xác! Năm 1: 2.000.000 × 1,06 = 2.120.000 đ. Năm 2: 2.120.000 × 1,06 = 2.247.200 đ.",
      },
      {
        id: "t3_mcq_2",
        question: "Yếu tố nào giúp lãi kép tạo ra chênh lệch lớn nhất đối với người bắt đầu tiết kiệm từ thời sinh viên?",
        options: [
          { id: "A", text: "Sự đều đặn và thời gian tích lũy đủ dài", isCorrect: true },
          { id: "B", text: "Rút hết tiền ra tiêu sau mỗi 2 tuần" },
          { id: "C", text: "Chỉ gửi 1 lần rồi bỏ quên không theo dõi" },
          { id: "D", text: "Vay thêm tiền để chi tiêu mong muốn" },
        ],
        explanation: "Đúng! Thời gian (n) nằm ở số mũ trong công thức (1+r)^n, nên bắt đầu sớm và duy trì đều đặn tạo hiệu ứng tăng trưởng vượt trội.",
      },
    ],
    tfQuestions: [
      {
        id: "t3_tf_1",
        statement: "Tiền lãi từ lãi kép tăng theo đường thẳng giống hệt như lãi đơn qua nhiều năm.",
        answer: false,
        explanation: "Sai. Lãi đơn tăng tuyến tính (đường thẳng), còn lãi kép tăng theo hàm số mũ (đường cong dốc dần theo thời gian).",
      },
      {
        id: "t3_tf_2",
        statement: "Duy trì tuần có tiền dư dương (Saved Money > 0) và nạp đều vào Hũ tiết kiệm là bước đệm thực tế để kích hoạt lãi kép.",
        answer: true,
        explanation: "Đúng! Khoản tiết kiệm nhỏ nhưng đều đặn hằng tuần/tháng sẽ tạo thành vốn gốc tăng liên tục cho lãi kép.",
      },
    ],
    scenarios: [
      {
        id: "t3_sc_1",
        tag: "Tái tích lũy",
        title: "Chuyển khoản chi Mong muốn lặp lại thành Quỹ tích lũy",
        prompt: "Mỗi tuần bạn tiết kiệm được 150.000 đ nhờ giảm 3 lần chi nhóm Mong muốn không cần thiết (~600.000 đ/tháng) và gửi tích lũy lãi suất 6%/năm ghép lãi hàng tháng. Sau 1 năm bạn có khoảng bao nhiêu?",
        quickChips: ["Gốc 7.200.000 đ", "Thêm ~200.000 đ tiền lãi", "Tổng ~7,4 triệu đồng"],
        guide: "• Tổng tiền gốc nạp đều: 600.000 × 12 = 7.200.000 đ.\n• Với lãi kép ~6%/năm ghép hàng tháng, tổng tích lũy đạt xấp xỉ 7.401.000 đ — tạo nền quỹ khẩn cấp vững chắc.",
      },
    ],
  },
  {
    id: 4,
    key: "risk_and_return",
    indexLabel: "Chủ đề 4",
    title: "Rủi ro và lợi nhuận",
    englishTitle: "Risk and return",
    shortTag: "OECD/INFE · Đầu tư an toàn",
    iconSymbol: "⚖️",
    desc: "Hiểu mối quan hệ đánh đổi giữa lợi nhuận kỳ vọng và mức độ rủi ro để không sập bẫy cam kết lãi cao.",
    theory: [
      {
        heading: "1. Quy luật cốt lõi: Lợi nhuận cao luôn đi kèm Rủi ro cao",
        text: "Không có kênh tài chính hợp pháp nào vừa cho lợi nhuận rất cao vừa tuyệt đối an toàn và rút lúc nào cũng được.\n• Gửi tiết kiệm ngân hàng: Rủi ro thấp, lợi nhuận vừa phải (~4–6%/năm).\n• Quỹ mở / Trái phiếu / Cổ phiếu: Lợi nhuận kỳ vọng cao hơn nhưng giá trị có thể biến động tăng/giảm ngắn hạn.\n• Crypto / Đầu cơ lướt sóng: Biên độ dao động rất lớn, có thể mất phần lớn vốn nếu thiếu kiến thức.",
      },
      {
        heading: "2. Nhận diện dấu hiệu lừa đảo 'Lãi cao - Không rủi ro'",
        text: "Nếu gặp lời mời góp vốn hoặc đầu tư cam kết 'lãi chắc chắn 3–10%/tháng, không bao giờ lỗ', đó là dấu hiệu điển hình của mô hình đa cấp tài chính (Ponzi) hoặc lừa đảo chiếm đoạt vốn.",
      },
      {
        heading: "3. Nguyên tắc dành cho sinh viên khi vượt mốc 1.000.000 đ tiết kiệm",
        text: "Khi Hũ tiết kiệm mới tích lũy được những triệu đồng đầu tiên, ưu tiên số 1 là bảo toàn vốn và xây Quỹ khẩn cấp trước. Chỉ trích một phần nhỏ vốn nhàn rỗi thực sự (không ảnh hưởng học phí/sinh hoạt) nếu muốn tìm hiểu đầu tư.",
      },
    ],
    mcqQuestions: [
      {
        id: "t4_mcq_1",
        question: "Một kênh đầu tư quảng cáo 'Cam kết lợi nhuận cố định 5%/tháng, rút gốc bất cứ lúc nào, rủi ro bằng 0'. Đánh giá nào chuẩn xác nhất?",
        options: [
          { id: "A", text: "Cực kỳ đáng ngờ, trái quy luật Rủi ro – Lợi nhuận và có dấu hiệu lừa đảo", isCorrect: true },
          { id: "B", text: "Cơ hội hiếm có nên vay thêm tiền để tham gia" },
          { id: "C", text: "An toàn tương đương gửi tiết kiệm ngân hàng" },
          { id: "D", text: "Phù hợp để dồn toàn bộ tiền học phí vào" },
        ],
        explanation: "Chính xác! Mức lãi suất 5%/tháng (~60%/năm) đi kèm lời hứa 'rủi ro bằng 0' là dấu hiệu cảnh báo đỏ của bẫy tài chính.",
      },
      {
        id: "t4_mcq_2",
        question: "Thứ tự ưu tiên hợp lý nhất khi Hũ tiết kiệm sinh viên vừa vượt mốc 1.000.000 đ là gì?",
        options: [
          { id: "A", text: "Ưu tiên giữ một phần làm Quỹ dự phòng an toàn trước khi nghĩ tới kênh rủi ro cao", isCorrect: true },
          { id: "B", text: "Dồn 100% vào mua coin mới lên sàn để nhân 10 lần" },
          { id: "C", text: "Rút hết để mua sắm ngay lập tức" },
          { id: "D", text: "Cho người lạ vay lấy lãi cao" },
        ],
        explanation: "Đúng! Xây lớp đệm an toàn giúp bạn không phải đi vay nóng khi có sự cố, sau đó mới cân nhắc kênh tăng trưởng phù hợp khẩu vị rủi ro.",
      },
    ],
    tfQuestions: [
      {
        id: "t4_tf_1",
        statement: "Kênh đầu tư có mức sinh lời kỳ vọng càng cao thì biến động giá trị và nguy cơ thua lỗ trong ngắn hạn thường càng lớn.",
        answer: true,
        explanation: "Đúng! Đây là nguyên tắc cân bằng cơ bản giữa Rủi ro và Lợi nhuận trên mọi thị trường tài chính.",
      },
      {
        id: "t4_tf_2",
        statement: "Sinh viên có thể dùng tiền đóng học phí sắp tới hạn để đầu tư cổ phiếu/crypto ngắn hạn vì chắc chắn sẽ có lời trước ngày nộp.",
        answer: false,
        explanation: "Sai. Tiền phục vụ nghĩa vụ ngắn hạn bắt buộc (học phí, tiền trọ) không được đặt vào tài sản biến động giá cao.",
      },
    ],
    scenarios: [
      {
        id: "t4_sc_1",
        tag: "Đầu tư & Rủi ro",
        title: "Cân nhắc khi thấy bạn bè rủ góp vốn hoặc mua coin/cổ phiếu",
        prompt: "Khi trong Hũ tiết kiệm vừa có 1.500.000 đ, một người quen rủ bạn góp hết số tiền này vào một kèo đầu tư hứa hẹn lãi 20% sau 2 tháng. Bạn cần kiểm tra 3 câu hỏi nào trước khi quyết định?",
        quickChips: ["Nếu mất có ảnh hưởng sinh hoạt?", "Nguồn sinh lời đến từ đâu?", "Đã có quỹ khẩn cấp chưa?"],
        guide: "• 1. Tiền này có phải tiền nhàn rỗi hoàn toàn không?\n• 2. Lợi nhuận 20%/2 tháng (~120%/năm) có cơ chế tạo giá trị thực tế hay trả người trước bằng tiền người sau?\n• 3. Nếu mất trắng khoản này, mình có phải đi vay ăn uống/đóng trọ không?",
      },
    ],
  },
  {
    id: 5,
    key: "definition_of_inflation",
    indexLabel: "Chủ đề 5",
    title: "Định nghĩa lạm phát",
    englishTitle: "Definition of inflation",
    shortTag: "OECD/INFE · KT&PL 11",
    iconSymbol: "📈",
    desc: "Hiểu đúng lạm phát là sự tăng mức giá chung liên tục (đo bằng CPI), phân biệt với biến động giá nhất thời.",
    theory: [
      {
        heading: "1. Khái niệm Lạm phát & Chỉ số giá tiêu dùng (CPI)",
        text: "• Lạm phát là sự tăng mức giá CHUNG các hàng hóa, dịch vụ của nền kinh tế một cách LIÊN TỤC trong một thời gian nhất định.\n• Chỉ số CPI đo biến động giá của một 'rổ hàng hóa thiết yếu' (lương thực, thực phẩm, nhà ở, điện nước, y tế, giao thông...) đối với mức tiêu dùng trung bình.\n• Công thức: Tỷ lệ lạm phát = [(CPI₁ − CPI₀) / CPI₀] × 100%.",
      },
      {
        heading: "2. Phân biệt Lạm phát với 'Tăng giá cục bộ'",
        text: "Không phải cứ một món ăn tăng giá hôm nay là lạm phát. Nếu chỉ một mặt hàng tăng giá ngắn hạn (ví dụ rau xanh tăng vài ngày do mưa bão) thì đó là biến động cung–cầu cục bộ. Lạm phát xảy ra khi mặt bằng giá chung nhiều nhóm hàng thiết yếu tăng đều và duy trì ở mức mới.",
      },
      {
        heading: "3. Ba mức độ lạm phát",
        text: "• Lạm phát vừa phải (0% – <10%/năm): Giá tăng chậm, kinh tế ổn định.\n• Lạm phát phi mã (10% – 1.000%/năm): Đồng tiền mất giá nhanh, chi phí sống leo thang.\n• Siêu lạm phát (>1.000%/năm): Gây khủng hoảng kinh tế nghiêm trọng.",
      },
    ],
    mcqQuestions: [
      {
        id: "t5_mcq_1",
        question: "Theo SGK KT&PL 11, lạm phát được định nghĩa chính xác là hiện tượng nào?",
        options: [
          { id: "A", text: "Mức giá một mặt hàng tăng cao trong vài ngày" },
          { id: "B", text: "Mức giá chung của nền kinh tế tăng cao và liên tục trong thời gian nhất định", isCorrect: true },
          { id: "C", text: "Một quán ăn gần trường tăng giá suất cơm trưa" },
          { id: "D", text: "Ngân hàng tăng lãi suất tiền gửi" },
        ],
        explanation: "Chính xác! Lạm phát phản ánh sự tăng mức giá CHUNG của rổ hàng hóa dịch vụ một cách liên tục, đo qua chỉ số CPI.",
      },
      {
        id: "t5_mcq_2",
        question: "Nếu một khoản chi thiết yếu (ăn uống, đi lại) hôm nay cao hơn 15% so với mức trung bình 14 ngày trước của bạn, bước kiểm chứng đầu tiên để xem có phải xu hướng tăng mặt bằng giá hay không là gì?",
        options: [
          { id: "A", text: "Xem đây là đột biến 1 lần hay nhiều khoản thiết yếu khác cũng đang tăng đều", isCorrect: true },
          { id: "B", text: "Kết luận ngay nền kinh tế đang siêu lạm phát" },
          { id: "C", text: "Bỏ ghi chép sổ chi tiêu để khỏi lo" },
          { id: "D", text: "Vay thêm tiền để bù vào khoản chênh" },
        ],
        explanation: "Đúng! Theo dõi lịch sử chi tiêu giúp phân biệt biến động nhất thời (đổi quán, phụ thu 1 lần) với xu hướng tăng mặt bằng giá chung.",
      },
    ],
    tfQuestions: [
      {
        id: "t5_tf_1",
        statement: "Chỉ số giá tiêu dùng (CPI) đo sự thay đổi giá cả của một rổ hàng hóa và dịch vụ thiết yếu phổ biến.",
        answer: true,
        explanation: "Đúng! CPI bao gồm thực phẩm, nhà ở, điện nước, giao thông, giáo dục, y tế...",
      },
      {
        id: "t5_tf_2",
        statement: "Lạm phát vừa phải (dưới 10%/năm) luôn chỉ gây hại hoàn toàn và không có bất kỳ tác động tích cực nào cho sản xuất.",
        answer: false,
        explanation: "Sai. Mức lạm phát vừa phải giúp kích thích tiêu dùng và tạo động lực mở rộng sản xuất kinh doanh.",
      },
    ],
    scenarios: [
      {
        id: "t5_sc_1",
        tag: "Nhận diện giá cả",
        title: "Phân biệt tăng đơn giá bữa ăn do phụ thu vs tăng giá chung",
        prompt: "Tháng này giá suất ăn quen thuộc từ 30.000 đ lên 35.000 đ, đồng thời tiền gửi xe và điện phòng trọ cũng nhích nhẹ. Điều này phản ánh khái niệm nào trong kinh tế học?",
        quickChips: ["Mặt bằng giá chung tăng", "Liên quan chỉ số CPI", "Sức mua tiền giảm"],
        guide: "• Khi nhiều hàng hóa thiết yếu (ăn uống, đi lại, điện nước) đồng loạt thiết lập mặt bằng giá mới cao hơn, đó là biểu hiện thực tế của lạm phát làm giảm sức mua đồng tiền.",
      },
    ],
  },
  {
    id: 6,
    key: "impact_of_inflation",
    indexLabel: "Chủ đề 6",
    title: "Tác động của lạm phát",
    englishTitle: "Impact of inflation",
    shortTag: "OECD/INFE · Sức mua & Ngân sách",
    iconSymbol: "📊",
    desc: "Hiểu cách giá sinh hoạt tăng thu hẹp sức mua trợ cấp cố định và chiến lược tái cân đối ngân sách sinh viên.",
    theory: [
      {
        heading: "1. Tác động trực tiếp lên thu nhập / trợ cấp cố định",
        text: "Sinh viên thường nhận trợ cấp gia đình hoặc học bổng cố định mỗi tháng (ví dụ 4.000.000 đ/tháng). Khi giá điện nước, tiền trọ, ăn uống tăng lên:\n• Số tiền danh nghĩa nhận được vẫn giữ nguyên.\n• Nhưng tỷ trọng chi Thiết yếu phình to (chạm >= 80% ngân sách), bóp nghẹt phần Mong muốn và Tiết kiệm — đây chính là 'hao hụt sức mua thực tế'.",
      },
      {
        heading: "2. Tác động lên tiền gửi & hợp đồng cố định",
        text: "• Lãi suất thực tế = Lãi suất danh nghĩa − Tỷ lệ lạm phát.\n• Nếu lạm phát cao hơn lãi suất gửi, sức mua của khoản tiền để yên bị âm.\n• Với các hóa đơn cố định (Khấu trừ ảo như điện, nước, ăn trưa), việc thực trả vượt mức trần dự phòng báo hiệu cần điều chỉnh lại dự toán tháng sau.",
      },
      {
        heading: "3. Cách sinh viên thích ứng & cân đối lại ngân sách",
        text: "• Cập nhật ngay mức trần Khấu trừ ảo sát giá mới để Hạn mức ngày không bị tính ảo.\n• Rà soát nhóm Mong muốn để cắt bớt chi rò rỉ (Latte factor), ưu tiên giữ vững phần Thiết yếu và Quỹ khẩn cấp.",
      },
    ],
    mcqQuestions: [
      {
        id: "t6_mcq_1",
        question: "Trợ cấp hằng tháng của bạn cố định ở mức 4.000.000 đ, trong khi giá tiền điện và thực phẩm tăng làm chi Thiết yếu tăng từ 60% lên 82% ngân sách. Hiện tượng này gọi là gì?",
        options: [
          { id: "A", text: "Sức mua thực tế của khoản trợ cấp bị thu hẹp do tác động lạm phát chi phí sống", isCorrect: true },
          { id: "B", text: "Thu nhập thực tế tăng lên" },
          { id: "C", text: "Lãi kép đang hoạt động" },
          { id: "D", text: "Đa dạng hóa danh mục thành công" },
        ],
        explanation: "Chính xác! Thu nhập danh nghĩa không đổi nhưng giá thiết yếu tăng sẽ làm thu hẹp sức mua và co hẹp phần tiền còn lại cho tiết kiệm.",
      },
      {
        id: "t6_mcq_2",
        question: "Khi hóa đơn thực tế (như tiền điện/nước) vượt mức trần dự phòng Khấu trừ ảo đã đặt trước, hành động đúng nhất để bảo vệ ngân sách kỳ tới là gì?",
        options: [
          { id: "A", text: "Điều chỉnh tăng mức trần dự phòng và giảm bớt hạn mức chi Mong muốn tương ứng", isCorrect: true },
          { id: "B", text: "Xóa luôn khoản cố định khỏi ngân sách" },
          { id: "C", text: "Tiếp tục chi nhóm Mong muốn như cũ" },
          { id: "D", text: "Vay nợ để giữ mức chi giải trí" },
        ],
        explanation: "Đúng! Điều chỉnh trần Khấu trừ ảo giúp Hạn mức ngày phản ánh đúng số tiền khả dụng thực tế còn lại.",
      },
    ],
    tfQuestions: [
      {
        id: "t6_tf_1",
        statement: "Khi tỷ lệ lạm phát cao hơn lãi suất tiền gửi ngân hàng, người gửi tiền bị giảm sức mua thực tế dù số dư trên sổ vẫn tăng nhẹ.",
        answer: true,
        explanation: "Đúng! Lãi suất thực = Lãi suất danh nghĩa - Tỷ lệ lạm phát < 0 nghĩa là sức mua thực tế đang giảm.",
      },
      {
        id: "t6_tf_2",
        statement: "Khi chi phí thiết yếu tăng cao trong khi trợ cấp cố định, sinh viên nên dùng khoản vay tiêu dùng để duy trì mức chi giải trí như trước.",
        answer: false,
        explanation: "Sai. Vay để chi tiêu khi chi phí sống tăng sẽ tạo gánh nặng trả nợ lãi cao ở các tháng sau; thay vào đó cần rà soát lại tỷ lệ chi Mong muốn.",
      },
    ],
    scenarios: [
      {
        id: "t6_sc_1",
        tag: "Cân đối ngân sách",
        title: "Hóa đơn Khấu trừ ảo vượt dự phòng khi thu nhập cố định",
        prompt: "Tháng này tiền điện nước thực tế vượt dự phòng 150.000 đ, đồng thời nhóm Thiết yếu đã chạm 85% ngân sách kỳ này. Bạn nên điều chỉnh 2 bước nào ngay trên EduFin?",
        quickChips: ["Cập nhật mức Khấu trừ ảo", "Giảm tạm chi Mong muốn", "Bảo toàn Hũ tiết kiệm"],
        guide: "• Bước 1: Điều chỉnh mức dự phòng Khấu trừ ảo kỳ sau sát hóa đơn mới để tránh hụt tiền cuối tháng.\n• Bước 2: Tạm giảm nhẹ hạn mức chi Mong muốn tuần này để bù phần vượt, không để lạm vào khoản Thiết yếu hay đi vay.",
      },
    ],
  },
  {
    id: 7,
    key: "risk_diversification",
    indexLabel: "Chủ đề 7",
    title: "Đa dạng hóa rủi ro",
    englishTitle: "Risk diversification",
    shortTag: "OECD/INFE · Phân bổ an toàn",
    iconSymbol: "🛡️",
    desc: "Không 'bỏ hết trứng vào một giỏ': tách bạch Quỹ khẩn cấp, Dự phòng tự do và các Quỹ mục tiêu khác nhau.",
    theory: [
      {
        heading: "1. Nguyên tắc 'Không bỏ hết trứng vào một giỏ'",
        text: "Đa dạng hóa rủi ro là việc phân bổ nguồn lực tài chính vào nhiều mục tiêu/lớp đệm khác nhau thay vì dồn 100% vào một chỗ duy nhất.\n• Khi một mục tiêu gặp biến cố hoặc cần chi đột xuất, bạn không bị 'vỡ trận' toàn bộ kế hoạch.",
      },
      {
        heading: "2. Tại sao phải tách Quỹ khẩn cấp và Dự phòng tự do?",
        text: "Nếu dồn 100% Hũ tiết kiệm vào duy nhất 1 Quỹ mục tiêu (ví dụ Quỹ đổi Laptop) và để Dự phòng tự do = 0 đ, khi xe hỏng hay ốm đột xuất, bạn sẽ buộc phải:\n• Phá vỡ Quỹ mục tiêu đang tích lũy (làm chậm tiến độ về đích), HOẶC\n• Đi vay nóng bên ngoài dù đang có tiền trong Hũ.",
      },
      {
        heading: "3. Cấu trúc phân bổ đa tầng gợi ý cho sinh viên",
        text: "• Lớp 1 — Quỹ khẩn cấp / Dự phòng tự do (20–30% Hũ tiết kiệm): Thanh khoản cao, sẵn sàng cho tình huống y tế, sửa xe.\n• Lớp 2 — Quỹ mục tiêu Ngắn hạn (học phí, thi chứng chỉ).\n• Lớp 3 — Quỹ mục tiêu Trung hạn (thiết bị học tập, nâng cao kỹ năng).",
      },
    ],
    mcqQuestions: [
      {
        id: "t7_mcq_1",
        question: "Một sinh viên có 2.000.000 đ trong Hũ tiết kiệm và phân bổ 100% vào Quỹ 'Du lịch hè', để Dự phòng tự do = 0 đ. Rủi ro lớn nhất của cách chia này là gì?",
        options: [
          { id: "A", text: "Khi gặp sự cố y tế/sửa xe đột xuất sẽ thiếu tiền xoay sở ngay hoặc phải rút phá mục tiêu", isCorrect: true },
          { id: "B", text: "Quỹ Du lịch hè tự động bị ngân hàng khóa" },
          { id: "C", text: "Tiền bị chia nhỏ nên mất giá nhanh hơn" },
          { id: "D", text: "Không có rủi ro nào vì tổng tiền vẫn là 2.000.000 đ" },
        ],
        explanation: "Chính xác! Thiếu lớp đệm Dự phòng tự do / Quỹ khẩn cấp khiến kế hoạch mục tiêu rất dễ đổ vỡ khi phát sinh rủi ro bất ngờ.",
      },
      {
        id: "t7_mcq_2",
        question: "Nếu bạn đã có 2 Quỹ mục tiêu (Mua Laptop và Du lịch), quỹ nào nên được bổ sung tiếp theo để đảm bảo nguyên tắc Đa dạng hóa rủi ro?",
        options: [
          { id: "A", text: "Quỹ khẩn cấp / Dự phòng rủi ro", isCorrect: true },
          { id: "B", text: "Quỹ mua thêm món đồ giải trí đắt tiền" },
          { id: "C", text: "Gộp cả 2 quỹ thành 1 quỹ ăn vặt" },
          { id: "D", text: "Không cần quỹ dự phòng vì sinh viên ít gặp sự cố" },
        ],
        explanation: "Đúng! Quỹ khẩn cấp là 'lá chắn' bảo vệ các quỹ mục tiêu khác khỏi bị rút non khi có sự cố.",
      },
    ],
    tfQuestions: [
      {
        id: "t7_tf_1",
        statement: "Đa dạng hóa rủi ro trong tài chính cá nhân chỉ áp dụng cho người đầu tư chứng khoán hàng tỷ đồng, không liên quan đến sinh viên.",
        answer: false,
        explanation: "Sai. Với sinh viên, đa dạng hóa bắt đầu ngay từ việc chia tiền giữa Dự phòng tự do / Quỹ khẩn cấp và các Quỹ mục tiêu ngắn - trung hạn.",
      },
      {
        id: "t7_tf_2",
        statement: "Giữ lại một phần Dự phòng tự do (hoặc Quỹ khẩn cấp riêng) trong Hũ tiết kiệm giúp bảo vệ tiến độ của các Quỹ mục tiêu khác.",
        answer: true,
        explanation: "Đúng! Khi phát sinh việc gấp, bạn dùng lớp đệm dự phòng mà không phải xáo trộn Quỹ học phí hay Quỹ thiết bị.",
      },
    ],
    scenarios: [
      {
        id: "t7_sc_1",
        tag: "Phân bổ nguồn lực",
        title: "Cơ cấu lại Hũ tiết kiệm đang dồn 100% vào 1 mục tiêu",
        prompt: "Bạn đang có 1.200.000 đ trong Hũ tiết kiệm và dồn hết vào 1 Quỹ mục tiêu, để Dự phòng tự do = 0 đ. Làm sao cơ cấu lại nhẹ nhàng mà vẫn giữ tiến độ mục tiêu?",
        quickChips: ["Chừa 20–30% cho Dự phòng", "Tạo Quỹ khẩn cấp nhỏ", "Giữ nhịp nạp hằng tuần"],
        guide: "• Giải pháp: Giữ 70–80% cho Quỹ mục tiêu chính, tách 20–30% (~250.000–350.000 đ) vào Dự phòng tự do hoặc Quỹ khẩn cấp riêng để có lớp đệm an toàn ngay lập tức.",
      },
    ],
  },
];

export function getTopicById(topicId) {
  return OECD_TOPICS.find((t) => t.id === Number(topicId)) || OECD_TOPICS[0];
}
