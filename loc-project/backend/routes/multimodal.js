const express = require("express");
const multer = require("multer");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// Multer: lưu ảnh vào bộ nhớ (memory) thay vì disk để dễ gửi sang Gemini
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // tối đa 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Chỉ chấp nhận file ảnh (JPEG, PNG, WebP, HEIC)."));
  },
});

// ─── Prompt dùng chung ────────────────────────────────────────────────────────
const TODAY = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

const PARSE_SYSTEM_PROMPT = `Bạn là trợ lý tài chính thông minh cho sinh viên Việt Nam.
Nhiệm vụ: Phân tích đầu vào (văn bản hoặc hình ảnh hóa đơn/chuyển khoản) và trả về JSON hợp lệ theo schema sau.
Hôm nay là ${TODAY()}.

SCHEMA (trả về JSON thuần, KHÔNG bọc trong markdown code block):
{
  "action": "create" | "update" | "delete" | "none",
  "transactions": [
    {
      "type": "expense" | "income",
      "category": "food" | "transport" | "study" | "entertainment" | "housing" | "shopping" | "health" | "borrowing" | "other" | "scholarship" | "allowance" | "parttime" | "other_income",
      "amount": <số tiền VND dạng số nguyên, không có dấu chấm/phẩy>,
      "note": "<mô tả ngắn gọn tiếng Việt>",
      "nature": "need" | "want",
      "is_borrowing": true | false,
      "borrowing_purpose": "<mục đích vay nếu is_borrowing=true, ví dụ 'Ăn uống hàng ngày', 'Tiền trọ / Điện nước', 'Học tập / Tài liệu', 'Y tế / Khẩn cấp', 'Đi lại bắt buộc', 'Mua sắm cá nhân', 'Ăn vặt / Trà sữa', 'Giải trí / Đi chơi', hoặc chuỗi rỗng>",
      "date": "<YYYY-MM-DD, mặc định hôm nay nếu không rõ>"
    }
  ],
  "updateInfo": {
    "newAmount": <số tiền mới nếu là đính chính/sửa đổi, số nguyên>,
    "newNote": "<tên hoặc mô tả mới nếu có>",
    "newCategory": "<danh mục mới nếu có>"
  },
  "groupExpense": {
    "detected": true | false,
    "totalAmount": <tổng số tiền>,
    "suggestedPeople": <số người đề xuất, 0 nếu không rõ>,
    "reason": "<lý do phát hiện là chi tiêu nhóm, ví dụ: 'Hóa đơn ăn uống nhóm', 'Tiền phòng trọ chung'>"
  },
  "confidence": "high" | "medium" | "low",
  "rawSummary": "<tóm tắt ngắn bằng tiếng Việt những gì bạn tìm thấy>"
}

QUY TẮC BẮT BUỘC VỀ HÀNH ĐỘNG (action):
1. "update" (Đính chính / sửa đổi giao dịch trước đó):
   - Khi người dùng nhận ra mình nhầm/lộn và sửa lại: "lộn 20k", "nhầm 20k", "sửa lại 20k", "20k mới đúng", "ý là 20k", "không phải 10k mà là 20k", "20k chứ không phải 10k", "lộn cafe 25k"...
   - Trả về action = "update", updateInfo chứa newAmount (VD: 20000), transactions để mảng rỗng [].
   - TUYỆT ĐỐI KHÔNG trả về action = "create" để tránh tính cộng dồn hai lần số tiền.
2. "delete" (Hủy / xóa giao dịch vừa tạo):
   - Khi người dùng yêu cầu hủy hoặc xóa: "hủy đi", "xóa đi", "nhầm rồi xóa đi", "lộn rồi đừng ghi", "thôi không tính nữa"...
   - Trả về action = "delete", transactions để mảng rỗng [].
3. "none" (Câu hỏi, câu giải thích, ví dụ giả định, trò chuyện thông thường):
   - Khi người dùng nói câu ví dụ ("ví dụ mình nhắn ăn sáng 10k"), câu giải thích quy tắc ("thì nó cập nhật 20k chứ k phải trừ 30k á nha"), câu hỏi thắc mắc ("tại sao lại trừ 30k vậy?")...
   - Trả về action = "none", transactions để mảng rỗng [].
4. "create" (Ghi nhận giao dịch mới):
   - Khi người dùng thực sự thông báo khoản thu hoặc chi tiêu mới: "ăn sáng 10k", "uống cafe 25k", "mẹ cho 500k"...
   - Trả về action = "create" và mảng transactions chứa giao dịch mới.

QUY TẮC BẮT BUỘC VỀ THU NHẬP (income) VÀ CHI TIÊU (expense):
1. THU NHẬP (income) - Mọi trường hợp tiền vào ví/tài khoản người dùng:
   - Người khác cho/tặng/chuyển: "cho tôi", "cho mình", "cho em", "[chủ ngữ] cho [tiền]" (mẹ cho 500k, bạn cho 50k, anh trai cho 200k...), "được cho", "được biếu", "được tặng", "lì xì", "mừng tuổi".
   - Tài khoản nhận tiền: "được cộng [tiền]", "được chuyển", "tài khoản được cộng", "nhận được", "ting ting", "được nạp", "tiền nhà gửi lên", "bố mẹ gửi tiền".
   - May mắn / bất ngờ: "nhặt được", "lượm được", "trúng số", "trúng thưởng", "nhặt được tiền".
   - Bán đồ / nhận lại tiền: "bán được", "thanh lý được", "người khác trả nợ", "bạn trả nợ", "hoàn tiền", "cashback", "thu về".
   - Thu nhập từ lao động / học tập: lương, thưởng, làm thêm, tiền tip, hoa hồng, dạy kèm, chạy xe grab kiếm được, học bổng.
   - Danh mục tương ứng:
     + "scholarship": học bổng, tiền thưởng thành tích học tập.
     + "allowance": tiền chu cấp từ gia đình, bố mẹ, người thân.
     + "parttime": lương, làm thêm, thù lao, tiền tip, chạy grab/be, gia sư.
     + "other_income": các khoản thu khác (nhặt được, được cộng, bạn cho, được cho tiền, lì xì, trúng thưởng, trả nợ, thanh lý đồ cũ...).

2. CHI TIÊU (expense) - Mọi trường hợp tiền ra khỏi ví:
   - Mua đồ, ăn uống, đi lại, giải trí, đóng tiền học, nộp tiền trọ, đóng tiền điện nước, mua sắm.
   - Người dùng cho người khác tiền hoặc cho mượn: "tôi cho bạn", "mình cho em", "cho nó mượn", "cho vay".
   - Bị rơi mất tiền, bị phạt: "bị rơi tiền", "bị phạt giao thông".

3. QUY TẮC NHẬN DIỆN KHOẢN VAY MƯỢN (is_borrowing):
   - Khi nội dung có các từ khóa như "vay", "mượn", "ứng tiền", "trả sau", "nợ bạn" (người dùng đi vay/mượn hoặc chi tiêu bằng tiền vay, KHÔNG phải cho người khác mượn):
     + Đặt is_borrowing = true, type = "expense".
     + Chọn danh mục chi tiêu cụ thể phù hợp (vd: food, housing, study, health, transport, shopping, entertainment) hoặc "borrowing" nếu không rõ danh mục cụ thể.
     + Phân loại nature ("need" cho Thiết yếu: ăn uống, tiền trọ, điện nước, học tập, y tế, đi lại bắt buộc; "want" cho Mong muốn: mua sắm cá nhân, ăn vặt, trà sữa, giải trí, đi chơi) và điền borrowing_purpose phù hợp.

4. QUY TẮC CHUNG KHÁC:
   - Số tiền VND: "k" hoặc "K" → nhân 1000; "tr" hoặc "triệu" → nhân 1.000.000; "đ" → giữ nguyên.
   - Phát hiện chi tiêu nhóm khi: thấy từ "cùng N người", "chia", "mấy đứa", "tiền phòng trọ", số người được đề cập rõ ràng.
   - Nếu không tìm thấy thông tin tài chính rõ ràng: trả về mảng transactions rỗng và confidence = "low".
   - Luôn trả về JSON hợp lệ, không thêm bất kỳ văn bản giải thích nào ngoài JSON.`;

// ─── Helper: gọi Gemini API ───────────────────────────────────────────────────
async function callGemini(apiKey, contents) {
  const candidateModels = [
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-flash-latest",
  ];
  let lastError = null;

  for (const model of candidateModels) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: PARSE_SYSTEM_PROMPT }] },
            contents,
            generationConfig: {
              temperature: 0.1, // thấp để kết quả nhất quán
              responseMimeType: "application/json",
            },
          }),
        }
      );

      const data = await response.json();
      if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        return { text: data.candidates[0].content.parts[0].text, model };
      }
      lastError = data.error?.message || `Model ${model} không phản hồi.`;
    } catch (err) {
      lastError = err.message;
    }
  }

  throw new Error(lastError || "Không thể kết nối tới Gemini API.");
}

// ─── Helper: parse và validate JSON từ Gemini ────────────────────────────────
function parseGeminiJson(text) {
  // Bóc markdown code block nếu Gemini vẫn bọc dù đã yêu cầu JSON thuần
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  const parsed = JSON.parse(cleaned);

  const action = ["create", "update", "delete", "none"].includes(parsed.action)
    ? parsed.action
    : (Array.isArray(parsed.transactions) && parsed.transactions.length > 0 ? "create" : "none");

  // Validate và làm sạch dữ liệu
  const validCategories = [
    "food", "transport", "study", "entertainment", "housing",
    "shopping", "health", "borrowing", "other", "scholarship", "allowance",
    "parttime", "other_income",
  ];
  const validTypes = ["income", "expense"];

  const transactions = (parsed.transactions || []).map((t) => {
    const cat = validCategories.includes(t.category) ? t.category : "other";
    const isBorrowing = Boolean(t.is_borrowing) || cat === "borrowing";
    const nature = ["need", "want"].includes(t.nature)
      ? t.nature
      : (["entertainment", "shopping"].includes(cat) ? "want" : "need");
    return {
      type: validTypes.includes(t.type) ? t.type : "expense",
      category: cat,
      amount: Math.abs(Math.round(Number(t.amount) || 0)),
      note: String(t.note || "").slice(0, 200),
      nature,
      is_borrowing: isBorrowing,
      borrowing_purpose: isBorrowing ? String(t.borrowing_purpose || "").slice(0, 120) : "",
      date: /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : TODAY(),
    };
  }).filter((t) => t.amount > 0);

  const groupExpense = parsed.groupExpense || { detected: false, totalAmount: 0, suggestedPeople: 0, reason: "" };

  return {
    action,
    transactions: action === "create" ? transactions : [],
    updateInfo: parsed.updateInfo || null,
    groupExpense,
    confidence: parsed.confidence || "medium",
    rawSummary: String(parsed.rawSummary || ""),
  };
}

// ─── Fast Vietnamese regex parser cho các câu lệnh thông dụng ─────────────────
function parseAmount(text) {
  const trCombinedMatch = text.match(/(\d+)\s*(?:tr|triệu)\s*(\d+)\s*(?:k|nghìn|ngàn)?/i);
  if (trCombinedMatch) {
    const main = parseInt(trCombinedMatch[1], 10) * 1000000;
    let sub = parseInt(trCombinedMatch[2], 10);
    if (sub < 10) sub = sub * 100000;
    else if (sub < 100) sub = sub * 10000;
    else if (sub < 1000) sub = sub * 1000;
    return main + sub;
  }
  const trMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:tr|triệu)/i);
  if (trMatch) return Math.round(parseFloat(trMatch[1].replace(",", ".")) * 1000000);
  const kMatch = text.match(/(\d+)\s*(?:k|nghìn|ngàn)\b/i);
  if (kMatch) return parseInt(kMatch[1], 10) * 1000;
  const numMatch = text.match(/(\d[\d.,]*)\s*(?:đ|vnd|dong|đồng)?/i);
  if (numMatch) {
    const cleanNum = numMatch[1].replace(/[.,]/g, "");
    const val = parseInt(cleanNum, 10);
    if (val >= 1000) return val;
    if (val > 0 && val < 1000 && /(?:k|nghìn|ngàn)/i.test(text)) return val * 1000;
  }
  return 0;
}

function parseSingleClause(clause) {
  const amount = parseAmount(clause);
  if (!amount || amount <= 0) return null;
  const text = clause.toLowerCase();

  let type = "expense";
  let category = "food";

  const isOutgoingGiving = /(?:tôi|tao|mình|em)\s+cho\s+(?:bạn|mượn|vay|nó|em|anh|chị|ai|người)/i.test(text) ||
                           /(?:cho\s+(?:bạn|nó|người khác)\s+mượn|cho\s+vay|cho\s+mượn)/i.test(text);

  const isBorrowingKeyword = !isOutgoingGiving &&
    /(?:\bvay\b|\bmượn\b|ứng\s*tiền|trả\s*sau|nợ\s*bạn|ứng\s*trước)/i.test(text);

  const isIncomeReceiving =
    !isBorrowingKeyword && (
    /(?:được\s+(?:cộng|chuyển|cho|tặng|biếu|lì\s*xì|thưởng|trả|gửi|hoàn|thối|bắn|nạp|chu\s*cấp))/i.test(text) ||
    /(?:nhặt|lượm|lụm)\s+được/i.test(text) ||
    /trúng\s*(?:số|thưởng|giải|vé\s*số|minigame|độc\s*đắc)/i.test(text) ||
    /(?:cho\s+(?:tôi|tao|mình|em|anh|chị|con|cháu))/i.test(text) ||
    /(?:ba|bố|mẹ|má|ông|bà|anh|chị|gia đình|bạn|người yêu)\s+cho\b/i.test(text) ||
    /(?:lương|thưởng|trợ\s*cấp|học\s*bổng|tiền\s*công|thù\s*lao|hoa\s*hồng|tiền\s*tip)/i.test(text) ||
    /(?:gia\s*đình|ba\s*mẹ|bố\s*mẹ|tiền\s*quê|tiền\s*nhà)\s*gửi/i.test(text) ||
    /(?:bán\s*(?:được|sách|đồ|quần|áo|xe|ve\s*chai)|thanh\s*lý|thu\s*(?:về|được)|trả\s*nợ\s*(?:cho\s*(?:tôi|mình|em))?|bạn\s+trả\s*nợ|hoàn\s*tiền|cashback)/i.test(text) ||
    /(?:nhận\s*(?:được|tiền|lương|thưởng)|chuyển\s*khoản\s*nhận|ting\s*ting)/i.test(text) ||
    /(?:kiếm\s*được|chạy\s*(?:grab|be|ship)\s*được)/i.test(text));

  if (!isOutgoingGiving && isIncomeReceiving) {
    type = "income";
    if (/(học\s*bổng|thành\s*tích\s*học)/i.test(text)) {
      category = "scholarship";
    } else if (/(trợ\s*cấp|ba\s*mẹ|bố\s*mẹ|gia\s*đình|tiền\s*nhà|tiền\s*quê|\bmẹ\b|\bba\b|\bbố\b|\bmá\b|ông\s*bà|chu\s*cấp)/i.test(text)) {
      category = "allowance";
    } else if (/(lương|làm\s*thêm|parttime|part-time|tiền\s*công|thù\s*lao|hoa\s*hồng|tiền\s*tip|chạy\s*(?:grab|be|ship)|gia\s*sư|dạy)/i.test(text)) {
      category = "parttime";
    } else {
      category = "other_income";
    }
  } else {
    if (/(ăn|uống|cơm|bún|phở|bánh|sáng|trưa|tối|cafe|cà phê|trà sữa|lẩu|nướng|nước|bánh mì)/i.test(text)) {
      category = "food";
    } else if (/(xăng|xe|grab|be|gojek|gửi xe|vé xe|bus|xe buýt|bắt xe)/i.test(text)) {
      category = "transport";
    } else if (/(sách|vở|học|học phí|tài liệu|in ấn|photo|bút)/i.test(text)) {
      category = "study";
    } else if (/(phim|game|chơi|du lịch|hát|karaoke|vé xem|billiards|net)/i.test(text)) {
      category = "entertainment";
    } else if (/(phòng|trọ|nhà|tiền phòng|tiền nhà|điện|nước|mạng|wifi)/i.test(text)) {
      category = "housing";
    } else if (/(áo|quần|giày|dép|mua sắm|shopee|lazada|tiki|mỹ phẩm)/i.test(text)) {
      category = "shopping";
    } else if (/(thuốc|khám|bệnh|viện|bác sĩ|nha khoa)/i.test(text)) {
      category = "health";
    } else if (isBorrowingKeyword) {
      category = "borrowing";
    } else {
      category = "other";
    }
  }

  let cleanNote = clause.replace(/(\d+[\d.,]*\s*(?:tr|triệu|k|nghìn|ngàn|đ|vnd|dong|đồng)?)/gi, "").trim();
  cleanNote = cleanNote.replace(/^(tôi|tao|mình|em|hôm nay|vừa|mới|và)\s+/i, "").trim();
  if (!cleanNote) cleanNote = type === "income" ? "Khoản thu" : "Chi tiêu";
  cleanNote = cleanNote.charAt(0).toUpperCase() + cleanNote.slice(1);

  const isWantByContext =
    ["entertainment", "shopping"].includes(category) ||
    /(trà sữa|ăn vặt|snack|cafe|cà phê|giải trí|đi chơi|mua sắm|quần áo|giày|mỹ phẩm|game|phim)/i.test(text);
  const nature = type === "expense" && isWantByContext ? "want" : "need";

  let borrowingPurpose = "";
  if (type === "expense" && isBorrowingKeyword) {
    if (category === "housing" || /(trọ|điện|nước|phòng)/i.test(text)) borrowingPurpose = "Tiền trọ / Điện nước";
    else if (category === "study" || /(học|sách|tài liệu|học phí)/i.test(text)) borrowingPurpose = "Học tập / Tài liệu";
    else if (category === "health" || /(thuốc|khám|bệnh|y tế)/i.test(text)) borrowingPurpose = "Y tế / Khẩn cấp";
    else if (category === "transport" || /(xe|xăng|bus|đi lại)/i.test(text)) borrowingPurpose = "Đi lại bắt buộc";
    else if (/(trà sữa|ăn vặt|cafe|cà phê)/i.test(text)) borrowingPurpose = "Ăn vặt / Trà sữa";
    else if (category === "shopping" || /(mua sắm|áo|quần|giày|shopee)/i.test(text)) borrowingPurpose = "Mua sắm cá nhân";
    else if (category === "entertainment" || /(chơi|phim|game|giải trí)/i.test(text)) borrowingPurpose = "Giải trí / Đi chơi";
    else if (category === "food") borrowingPurpose = "Ăn uống hàng ngày";
    else borrowingPurpose = cleanNote;
  }

  return {
    type,
    category,
    amount,
    note: cleanNote,
    nature,
    is_borrowing: type === "expense" && isBorrowingKeyword,
    borrowing_purpose: borrowingPurpose,
    date: TODAY(),
  };
}

function tryFastParseVietnamese(rawText, targetTx = null) {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // 1. Kiểm tra câu ví dụ, giả định, câu hỏi giải thích, phản hồi quy tắc (KHÔNG PHẢI GIAO DỊCH)
  if (
    /^(?:ví\s*dụ|giả\s*sử|thử\s*ví\s*dụ|thử\s*nhắn|nếu\s*giả\s*sử)(?:\s|$|[.,:;!?])/i.test(lower) ||
    /(?:chứ\s+(?:không|k|ko)\s+phải\s+trừ|sao\s+lại\s+trừ|tại\s+sao.*trừ|thì\s+nó\s+(?:phải\s+)?cập\s*nhật|tính\s+cả\s+hai|cộng\s+dồn)/i.test(lower)
  ) {
    return {
      action: "none",
      transactions: [],
      confidence: "high",
      rawSummary: "Tin nhắn hội thoại thông thường (không phát sinh giao dịch)",
    };
  }

  // 2. Kiểm tra yêu cầu hủy / xóa giao dịch vừa tạo
  const isDelete = /(?:(?:lộn|nhầm)\s+(?:rồi\s+)?(?:xóa|xoá|hủy)\s*đi|(?:hủy|xoá|xóa)\s+(?:đi|khoản|giao\s*dịch|giúp|nha|nhé|bỏ)|(?:lộn|nhầm)\s+(?:rồi\s+)?đừng\s+(?:ghi|lưu|tính)|(?:thôi\s+)?đừng\s+(?:ghi|lưu|tính)|thôi\s+bỏ\s+qua)/i.test(lower);
  if (isDelete && targetTx) {
    return {
      action: "delete",
      transactions: [],
      targetTransaction: targetTx,
      confidence: "high",
      rawSummary: `Đã hủy/xóa khoản "${targetTx.note}" (${Number(targetTx.amount).toLocaleString("vi-VN")} đ)`,
    };
  }

  // 3. Kiểm tra yêu cầu đính chính / sửa đổi (Correction / Update)
  const isCorrection = /(?:^|\b)(?:lộn|nhầm|sửa|chỉnh|đổi|thay|mới\s+đúng|mới\s+chuẩn|ý\s+(?:mình|em|là)|à\s+(?:không|quên|nhầm|lộn)?|chứ\s+(?:không|k|ko)\s+phải|không\s+phải.*mà\s+là)/i.test(lower);

  if (isCorrection) {
    let newAmount = 0;
    // Kiểm tra cấu trúc '20k chứ không phải 10k' hoặc 'không phải 10k mà là 20k'
    const truocChuMatch = lower.match(/(.*?)\s+(?:chứ\s+(?:không|k|ko)\s+phải)/i);
    const khongPhaiMaLaMatch = lower.match(/(?:không|k|ko)\s+phải\s+(.*?)\s+(?:mà|là)\s+(.*)/i);

    if (khongPhaiMaLaMatch) {
      newAmount = parseAmount(khongPhaiMaLaMatch[2]);
    } else if (truocChuMatch) {
      newAmount = parseAmount(truocChuMatch[1]);
    } else {
      newAmount = parseAmount(lower);
    }

    if (targetTx) {
      if (newAmount === 0) newAmount = Number(targetTx.amount);

      let cleanNote = lower
        .replace(/(\d+[\d.,]*\s*(?:tr|triệu|k|nghìn|ngàn|đ|vnd|dong|đồng)?)/gi, "")
        .replace(/(?:lộn|nhầm|sửa|chỉnh|đổi|thay|thành|lại|là|nha|nhé|á|ạ|ơi|rồi|mới\s+đúng|mới\s+chuẩn|ý\s+(?:mình|em|là)|à\s+(?:không|quên|nhầm|lộn)?|chứ\s+(?:không|k|ko)\s+phải.*|không\s+phải.*mà\s+là)/gi, "")
        .trim();

      let newNote = targetTx.note;
      let newCategory = targetTx.category;

      if (cleanNote && cleanNote.length >= 2) {
        newNote = cleanNote.charAt(0).toUpperCase() + cleanNote.slice(1);
        if (/(ăn|uống|cơm|bún|phở|bánh|sáng|trưa|tối|cafe|cà phê|trà sữa|lẩu|nướng|nước|bánh mì)/i.test(cleanNote)) newCategory = "food";
        else if (/(xăng|xe|grab|be|gojek|gửi xe|vé xe|bus|xe buýt|bắt xe)/i.test(cleanNote)) newCategory = "transport";
        else if (/(sách|vở|học|học phí|tài liệu|in ấn|photo|bút)/i.test(cleanNote)) newCategory = "study";
        else if (/(phim|game|chơi|du lịch|hát|karaoke|vé xem|billiards|net)/i.test(cleanNote)) newCategory = "entertainment";
        else if (/(phòng|trọ|nhà|tiền phòng|tiền nhà|điện|nước|mạng|wifi)/i.test(cleanNote)) newCategory = "housing";
        else if (/(áo|quần|giày|dép|mua sắm|shopee|lazada|tiki|mỹ phẩm)/i.test(cleanNote)) newCategory = "shopping";
        else if (/(thuốc|khám|bệnh|viện|bác sĩ|nha khoa)/i.test(cleanNote)) newCategory = "health";
      }

      return {
        action: "update",
        transactions: [],
        targetTransaction: {
          id: targetTx.id,
          amount: newAmount,
          oldAmount: Number(targetTx.amount),
          note: newNote,
          category: newCategory,
          type: targetTx.type || "expense",
        },
        confidence: "high",
        rawSummary: `Cập nhật "${newNote}" từ ${Number(targetTx.amount).toLocaleString("vi-VN")} đ thành ${newAmount.toLocaleString("vi-VN")} đ`,
      };
    } else if (newAmount > 0) {
      return {
        action: "create",
        transactions: [
          {
            type: "expense",
            category: "food",
            amount: newAmount,
            note: "Chi tiêu",
            date: TODAY(),
          },
        ],
        confidence: "medium",
        rawSummary: `Chi tiêu: ${newAmount.toLocaleString("vi-VN")} đ`,
      };
    }
  }

  // 4. Nếu có từ khóa chia tiền/nhóm thì để Gemini xử lý
  if (/(cùng|chia|mấy đứa|mỗi người)/i.test(lower)) {
    return null;
  }

  // 5. Tách câu thành các mệnh đề nếu có nhiều khoản: "ăn sáng 25k, uống nước 30k"
  const clauses = rawText.split(/[,;\n+]|\s+và\s+/i).map(c => c.trim()).filter(Boolean);
  const foundTxs = [];

  for (const clause of clauses) {
    const tx = parseSingleClause(clause);
    if (tx) foundTxs.push(tx);
  }

  if (foundTxs.length === 0) return null;

  return {
    action: "create",
    transactions: foundTxs,
    groupExpense: {
      detected: false,
      totalAmount: 0,
      suggestedPeople: 0,
      reason: "",
    },
    confidence: "high",
    rawSummary: foundTxs.map(t => `${t.note}: ${t.amount.toLocaleString("vi-VN")} đ`).join(", "),
  };
}

// ─── POST /api/multimodal/text ────────────────────────────────────────────────
router.post("/text", async (req, res) => {
  try {
    const { text, lastTransaction } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Vui lòng cung cấp câu lệnh văn bản." });
    }

    // Lấy thông tin giao dịch gần nhất nếu client không gửi kèm
    let targetTx = lastTransaction;
    if (!targetTx && req.userId) {
      const [rows] = await pool.query(
        "SELECT id, type, category, amount, note, DATE_FORMAT(tx_date, '%Y-%m-%d') AS date FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        [req.userId]
      );
      if (rows.length > 0) {
        targetTx = { ...rows[0], amount: Number(rows[0].amount) };
      }
    }

    // 1. Thử phân tích nhanh với các câu lệnh tiếng Việt chuẩn (phản hồi tức thì)
    const fastResult = tryFastParseVietnamese(text, targetTx);
    if (fastResult) {
      return res.json(fastResult);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return res.status(400).json({ error: "Chưa cấu hình GEMINI_API_KEY." });
    }

    let promptContext = `Phân tích câu lệnh tài chính sau: "${text.trim()}"`;
    if (targetTx) {
      promptContext += `\nGiao dịch gần nhất trước đó của người dùng: [ID: ${targetTx.id}, Tên: "${targetTx.note}", Số tiền: ${targetTx.amount} đ, Loại: ${targetTx.type}, Danh mục: ${targetTx.category}]. Nếu câu lệnh là đính chính/sửa lại khoản này, hãy trả về action="update".`;
    }

    const contents = [
      {
        role: "user",
        parts: [{ text: promptContext }],
      },
    ];

    const { text: geminiText } = await callGemini(apiKey, contents);
    const result = parseGeminiJson(geminiText);

    if (result.action === "update" && targetTx) {
      const newAmount = result.updateInfo?.newAmount ? Number(result.updateInfo.newAmount) : targetTx.amount;
      const newNote = result.updateInfo?.newNote || targetTx.note;
      const newCategory = result.updateInfo?.newCategory || targetTx.category;
      result.targetTransaction = {
        id: targetTx.id,
        amount: newAmount,
        oldAmount: Number(targetTx.amount),
        note: newNote,
        category: newCategory,
        type: targetTx.type,
      };
      result.rawSummary = `Cập nhật "${newNote}" từ ${Number(targetTx.amount).toLocaleString("vi-VN")} đ thành ${newAmount.toLocaleString("vi-VN")} đ`;
    } else if (result.action === "delete" && targetTx) {
      result.targetTransaction = targetTx;
      result.rawSummary = `Đã hủy/xóa khoản "${targetTx.note}" (${Number(targetTx.amount).toLocaleString("vi-VN")} đ)`;
    }

    res.json(result);
  } catch (err) {
    console.error("Lỗi multimodal/text:", err.message);
    if (err instanceof SyntaxError) {
      return res.status(422).json({ error: "AI trả về dữ liệu không hợp lệ, vui lòng thử lại." });
    }
    res.status(500).json({ error: "Có lỗi xảy ra khi phân tích văn bản." });
  }
});

// ─── POST /api/multimodal/image ───────────────────────────────────────────────
router.post("/image", upload.single("image"), async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return res.status(400).json({ error: "Chưa cấu hình GEMINI_API_KEY." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Vui lòng upload file ảnh (JPEG, PNG, WebP)." });
    }

    // Chuyển buffer sang base64
    const base64Image = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;

    const contents = [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Image,
            },
          },
          {
            text: "Đây là ảnh hóa đơn hoặc ảnh chuyển khoản. Hãy phân tích và trích xuất thông tin tài chính.",
          },
        ],
      },
    ];

    const { text: geminiText } = await callGemini(apiKey, contents);
    const result = parseGeminiJson(geminiText);

    res.json(result);
  } catch (err) {
    console.error("Lỗi multimodal/image:", err.message);
    if (err instanceof SyntaxError) {
      return res.status(422).json({ error: "AI không đọc được hình ảnh này, vui lòng thử ảnh khác hoặc nhập thủ công." });
    }
    if (err.message && err.message.includes("Chỉ chấp nhận")) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "Có lỗi xảy ra khi phân tích hình ảnh." });
  }
});

module.exports = router;
