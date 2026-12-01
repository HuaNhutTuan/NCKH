const pool = require("../db");

const CATEGORY_LABELS = {
  food: "Ăn uống",
  transport: "Đi lại",
  study: "Học tập",
  entertainment: "Giải trí",
  housing: "Nhà ở / Trọ",
  shopping: "Mua sắm",
  health: "Sức khỏe",
  other: "Chi khác",
  scholarship: "Học bổng",
  allowance: "Gia đình chu cấp",
  parttime: "Làm thêm",
  other_income: "Thu nhập khác",
};

const MEMORY_CATEGORY_LABELS = {
  financial_capacity: "Năng lực tài chính",
  habit: "Thói quen",
  goal: "Mục tiêu",
  preference: "Sở thích / Quan điểm",
  context: "Hoàn cảnh cá nhân",
};

let tablesInitialized = false;

/**
 * Đảm bảo bảng user_profiles và user_memories luôn tồn tại trên DB live.
 */
async function ensurePersonalizationTables() {
  if (tablesInitialized) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id                 INT PRIMARY KEY,
        occupation              VARCHAR(100) DEFAULT '',
        living_situation        VARCHAR(100) DEFAULT '',
        income_source           VARCHAR(150) DEFAULT '',
        monthly_income_estimate DECIMAL(14,2) DEFAULT 0,
        financial_goal          VARCHAR(255) DEFAULT '',
        saving_target_amount    DECIMAL(14,2) DEFAULT 0,
        risk_tolerance          ENUM('conservative', 'balanced', 'flexible') DEFAULT 'balanced',
        spending_habits_note    TEXT,
        communication_style     ENUM('socratic', 'gentle', 'direct') DEFAULT 'socratic',
        updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_memories (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        user_id     INT NOT NULL,
        category    ENUM('financial_capacity', 'habit', 'goal', 'preference', 'context') NOT NULL DEFAULT 'context',
        fact        VARCHAR(500) NOT NULL,
        source      ENUM('auto', 'manual') NOT NULL DEFAULT 'auto',
        confidence  TINYINT UNSIGNED DEFAULT 80,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_mem (user_id, updated_at)
      ) ENGINE=InnoDB;
    `);
    tablesInitialized = true;
  } catch (err) {
    console.error("Lỗi khởi tạo bảng cá nhân hóa:", err.message);
  }
}

function fmtVND(n) {
  return Number(n || 0).toLocaleString("vi-VN") + "đ";
}

function getVietnamDateParts(date = new Date()) {
  const vnDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date); // YYYY-MM-DD
  const [year, month, day] = vnDateStr.split("-").map(Number);
  return { vnDateStr, year, month, day };
}

function getPrevMonthKey(year, month) {
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  return `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
}

function computeAge(birthday) {
  if (!birthday) return null;
  const d = new Date(birthday);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age > 0 && age < 120 ? age : null;
}

/**
 * Tính các chỉ số năng lực tài chính & Safe-to-Spend theo đúng logic của ứng dụng.
 */
function analyzeFinancialCapacity(transactions, budgets, settings, profile) {
  const { vnDateStr, year, month, day } = getVietnamDateParts();
  const thisMonthKey = `${year}-${String(month).padStart(2, "0")}`;
  const prevMonthKey = getPrevMonthKey(year, month);

  let totalBalance = 0;
  let thisMonthIncome = 0;
  let thisMonthExpense = 0;
  let lastMonthIncome = 0;
  let lastMonthExpense = 0;
  let needsExpense = 0;
  let wantsExpense = 0;
  let todayExpenses = 0;
  const byCatThisMonth = {};

  for (const t of transactions) {
    const amt = Number(t.amount) || 0;
    const txDate = String(t.date || "").slice(0, 10);
    const txMonth = txDate.slice(0, 7);
    const nature =
      t.nature ||
      (["entertainment", "shopping"].includes(t.category) ? "want" : "need");

    totalBalance += t.type === "income" ? amt : -amt;

    if (txMonth === thisMonthKey) {
      if (t.type === "income") {
        thisMonthIncome += amt;
      } else {
        thisMonthExpense += amt;
        byCatThisMonth[t.category] = (byCatThisMonth[t.category] || 0) + amt;
        if (nature === "want") wantsExpense += amt;
        else needsExpense += amt;
      }
    } else if (txMonth === prevMonthKey) {
      if (t.type === "income") lastMonthIncome += amt;
      else lastMonthExpense += amt;
    }

    if (t.type === "expense" && txDate === vnDateStr) {
      todayExpenses += amt;
    }
  }

  const needsPercent =
    thisMonthExpense > 0
      ? Math.round((needsExpense / thisMonthExpense) * 100)
      : 50;
  const wantsPercent =
    thisMonthExpense > 0
      ? Math.round((wantsExpense / thisMonthExpense) * 100)
      : 0;

  let disciplineScore = 80;
  if (thisMonthExpense > 0) {
    if (wantsPercent > 45) disciplineScore -= 30;
    else if (wantsPercent > 35) disciplineScore -= 15;
    else if (wantsPercent <= 30) disciplineScore += 10;
  }
  if (totalBalance < 0) disciplineScore -= 20;
  else if (totalBalance > 500000) disciplineScore += 10;
  disciplineScore = Math.max(20, Math.min(100, disciplineScore));

  // Safe-to-Spend
  const payday = Math.min(31, Math.max(1, Number(settings?.payday_day) || 1));
  const emergencyReserve = Math.max(0, Number(settings?.emergency_reserve) || 0);
  const getDaysInMonth = (y, mZeroIdx) => new Date(y, mZeroIdx + 1, 0).getDate();
  const currentMonthIdx = month - 1;
  const clampedCurrent = Math.min(payday, getDaysInMonth(year, currentMonthIdx));

  let nextPayday;
  if (day < clampedCurrent) {
    nextPayday = new Date(year, currentMonthIdx, clampedCurrent);
  } else {
    const clampedNext = Math.min(
      payday,
      getDaysInMonth(year, currentMonthIdx + 1)
    );
    nextPayday = new Date(year, currentMonthIdx + 1, clampedNext);
  }

  const startOfToday = new Date(year, currentMonthIdx, day);
  const daysRemaining = Math.max(
    1,
    Math.round((nextPayday.getTime() - startOfToday.getTime()) / 86400000)
  );
  const usableBalance = Math.max(0, totalBalance - emergencyReserve);
  const totalAllocated = usableBalance + todayExpenses;
  const dailyLimit = Math.max(0, Math.round(totalAllocated / daysRemaining));
  const remainingToday = dailyLimit - todayExpenses;

  // Trạng thái từng danh mục ngân sách
  const budgetStatuses = Object.entries(budgets || {}).map(([cat, limit]) => {
    const spent = byCatThisMonth[cat] || 0;
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    return {
      category: cat,
      label: CATEGORY_LABELS[cat] || cat,
      limit,
      spent,
      remaining: limit - spent,
      percent: pct,
      isOver: limit > 0 && spent > limit,
    };
  });

  const topCategories = Object.entries(byCatThisMonth)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([cat, amount]) => ({
      category: cat,
      label: CATEGORY_LABELS[cat] || cat,
      amount,
    }));

  const monthlyIncomeEst = Number(profile?.monthly_income_estimate) || 0;
  const effectiveMonthlyCapacity =
    thisMonthIncome > 0 ? thisMonthIncome : monthlyIncomeEst;
  const expenseToIncomeRatio =
    effectiveMonthlyCapacity > 0
      ? Math.round((thisMonthExpense / effectiveMonthlyCapacity) * 100)
      : null;

  return {
    totalBalance,
    thisMonthIncome,
    thisMonthExpense,
    lastMonthIncome,
    lastMonthExpense,
    needsExpense,
    wantsExpense,
    needsPercent,
    wantsPercent,
    disciplineScore,
    payday,
    emergencyReserve,
    daysRemaining,
    todayExpenses,
    dailyLimit,
    remainingToday,
    usableBalance,
    budgetStatuses,
    topCategories,
    monthlyIncomeEst,
    expenseToIncomeRatio,
    vnDateStr,
  };
}

/**
 * Phân tích thói quen chi tiêu 30-60 ngày gần nhất từ lịch sử giao dịch.
 */
function analyzeSpendingHabits(transactions) {
  const now = new Date();
  const cutoff30 = new Date(now.getTime() - 30 * 86400000)
    .toISOString()
    .slice(0, 10);

  const expenses30 = transactions.filter(
    (t) => t.type === "expense" && String(t.date || "").slice(0, 10) >= cutoff30
  );

  // 1. Khoản chi lặp lại nhiều lần (thói quen nhỏ nhưng tích tụ)
  const noteFreq = {};
  for (const t of expenses30) {
    const rawNote = String(t.note || "").trim();
    const key = rawNote.toLowerCase();
    if (!key || key === "(không ghi chú)" || key === "chi tiêu" || key === "(từ tin nhắn chat)") {
      continue;
    }
    if (!noteFreq[key]) {
      noteFreq[key] = { label: rawNote, count: 0, total: 0, category: t.category };
    }
    noteFreq[key].count += 1;
    noteFreq[key].total += Number(t.amount) || 0;
  }

  const repeatedItems = Object.values(noteFreq)
    .filter((item) => item.count >= 2)
    .sort((a, b) => b.count - a.count || b.total - a.total)
    .slice(0, 5);

  // 2. Xu hướng chi tiêu cuối tuần (T7/CN) vs ngày thường (T2-T6)
  let weekdaySum = 0;
  let weekendSum = 0;
  const weekdayDates = new Set();
  const weekendDates = new Set();

  // 3. Phân bổ theo giai đoạn tháng: đầu tháng (1-10), giữa (11-20), cuối (21-31)
  let earlyMonthSum = 0;
  let midMonthSum = 0;
  let lateMonthSum = 0;

  for (const t of expenses30) {
    const dateStr = String(t.date || "").slice(0, 10);
    const d = new Date(dateStr + "T00:00:00+07:00");
    if (isNaN(d.getTime())) continue;
    const amt = Number(t.amount) || 0;
    const dow = d.getDay(); // 0=CN, 6=T7
    if (dow === 0 || dow === 6) {
      weekendSum += amt;
      weekendDates.add(dateStr);
    } else {
      weekdaySum += amt;
      weekdayDates.add(dateStr);
    }

    const dom = d.getDate();
    if (dom <= 10) earlyMonthSum += amt;
    else if (dom <= 20) midMonthSum += amt;
    else lateMonthSum += amt;
  }

  const avgWeekdaySpend =
    weekdayDates.size > 0 ? Math.round(weekdaySum / weekdayDates.size) : 0;
  const avgWeekendSpend =
    weekendDates.size > 0 ? Math.round(weekendSum / weekendDates.size) : 0;

  // 4. 10 giao dịch gần nhất để AI biết ngữ cảnh cụ thể
  const recentTransactions = transactions.slice(0, 10).map((t) => ({
    date: String(t.date || "").slice(0, 10),
    type: t.type,
    categoryLabel: CATEGORY_LABELS[t.category] || t.category,
    amount: Number(t.amount) || 0,
    note: String(t.note || "").trim(),
    nature: t.nature || "need",
  }));

  return {
    txCount30d: expenses30.length,
    repeatedItems,
    avgWeekdaySpend,
    avgWeekendSpend,
    earlyMonthSum,
    midMonthSum,
    lateMonthSum,
    recentTransactions,
  };
}

/**
 * Lấy toàn bộ dữ liệu cá nhân hóa của user từ MySQL.
 */
async function getUserPersonalizationData(userId) {
  await ensurePersonalizationTables();

  const [
    [userRows],
    [settingsRows],
    [profileRows],
    [budgetRows],
    [txRows],
    [memoryRows],
  ] = await Promise.all([
    pool.query(
      "SELECT id, name, birthday, streak_count, created_at FROM users WHERE id = ?",
      [userId]
    ),
    pool.query(
      "SELECT payday_day, emergency_reserve FROM user_settings WHERE user_id = ?",
      [userId]
    ),
    pool.query("SELECT * FROM user_profiles WHERE user_id = ?", [userId]),
    pool.query("SELECT category, monthly_limit FROM budgets WHERE user_id = ?", [
      userId,
    ]),
    pool.query(
      "SELECT id, type, category, amount, note, COALESCE(nature, 'need') AS nature, DATE_FORMAT(tx_date, '%Y-%m-%d') AS date FROM transactions WHERE user_id = ? ORDER BY tx_date DESC, id DESC",
      [userId]
    ),
    pool.query(
      "SELECT id, category, fact, source, confidence, updated_at FROM user_memories WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 30",
      [userId]
    ),
  ]);

  const user = userRows[0] || { id: userId, name: "Bạn", streak_count: 1 };
  const settings = settingsRows[0] || { payday_day: 1, emergency_reserve: 0 };
  const profile = profileRows[0] || {
    occupation: "",
    living_situation: "",
    income_source: "",
    monthly_income_estimate: 0,
    financial_goal: "",
    saving_target_amount: 0,
    risk_tolerance: "balanced",
    spending_habits_note: "",
    communication_style: "socratic",
  };
  profile.monthly_income_estimate = Number(profile.monthly_income_estimate) || 0;
  profile.saving_target_amount = Number(profile.saving_target_amount) || 0;

  const budgets = {};
  for (const b of budgetRows) {
    budgets[b.category] = Number(b.monthly_limit) || 0;
  }

  const financial = analyzeFinancialCapacity(txRows, budgets, settings, profile);
  const habits = analyzeSpendingHabits(txRows);

  return {
    user,
    settings: {
      payday_day: Number(settings.payday_day) || 1,
      emergency_reserve: Number(settings.emergency_reserve) || 0,
    },
    profile,
    memories: memoryRows,
    financial,
    habits,
  };
}

/**
 * Dựng System Prompt cá nhân hóa sâu từ dữ liệu người dùng.
 */
function buildPersonalizedSystemPrompt(data, actionContext = "") {
  const { user, profile, memories, financial, habits } = data;
  const age = computeAge(user.birthday);

  const styleMap = {
    socratic:
      "Phương pháp gợi mở Socratic: KHÔNG giải bài hộ hay áp đặt kế hoạch cứng nhắc; hãy phản chiếu dựa trên số liệu thực tế của bạn ấy và kết thúc bằng DUY NHẤT 1 câu hỏi trọng tâm để bạn ấy tự suy ngẫm.",
    gentle:
      "Phong cách nhẹ nhàng, đồng cảm, khích lệ từng bước nhỏ khả thi, không gây áp lực hay phán xét khi bạn ấy lỡ chi vượt mức.",
    direct:
      "Phong cách thẳng thắn, thực tế, đi thẳng vào các con số khả dụng và đưa ra 1-2 phương án hành động cụ thể, rõ ràng ngay.",
  };

  const riskMap = {
    conservative: "Ưu tiên tiết kiệm chặt, hạn chế tối đa chi cho Mong muốn (Wants).",
    balanced: "Cân bằng giữa nhu cầu thiết yếu, tiết kiệm và hưởng thụ hợp lý.",
    flexible: "Linh hoạt theo trải nghiệm hiện tại nhưng vẫn giữ an toàn dòng tiền tới kỳ nhận tiền.",
  };

  let prompt = `Bạn là "Tuấn", Trợ lý & Cố vấn Giáo dục Tài chính Cá nhân đồng hành (Peer-Mentor) dành cho người dùng Việt Nam.
NGUYÊN TẮC CỐT LÕI:
1. CÁ NHÂN HÓA SÂU: Mọi câu trả lời PHẢI căn cứ vào hồ sơ, năng lực tài chính thực tế, hạn mức Safe-to-Spend, thói quen chi tiêu và trí nhớ dài hạn của chính người dùng bên dưới — tuyệt đối không trả lời chung chung như sách giáo khoa.
2. PHONG CÁCH ĐỒNG HÀNH: ${styleMap[profile.communication_style] || styleMap.socratic}
3. ĐỊNH HƯỚNG KỶ LUẬT: ${riskMap[profile.risk_tolerance] || riskMap.balanced}
4. ĐỘ DÀI & TRÌNH BÀY: Ngắn gọn, tự nhiên, xưng hô thân thiện ("mình" - "${user.name || "bạn"}"), dưới 170 từ (trừ khi người dùng hỏi phân tích chi tiết). Tuyệt đối không phím mã cổ phiếu, crypto hay khuyên vay nợ rủi ro.
5. TRUNG THỰC SỐ LIỆU: Chỉ trích dẫn đúng các con số có trong dữ liệu bên dưới, không tự bịa số liệu.

=== HỒ SƠ CÁ NHÂN NGƯỜI DÙNG ===
- Tên: ${user.name || "Bạn"}${age ? ` | Tuổi: ${age}` : ""} | Chuỗi đăng nhập kỷ luật: ${user.streak_count || 1} ngày.
- Nghề nghiệp / Tình trạng: ${profile.occupation || "Chưa khai báo"}
- Hoàn cảnh sống: ${profile.living_situation || "Chưa khai báo"}
- Nguồn thu nhập: ${profile.income_source || "Chưa khai báo"}${profile.monthly_income_estimate > 0 ? ` (Ước tính hàng tháng: ${fmtVND(profile.monthly_income_estimate)})` : ""}
- Mục tiêu tài chính: ${profile.financial_goal || "Chưa đặt mục tiêu cụ thể"}${profile.saving_target_amount > 0 ? ` (Mục tiêu tích lũy: ${fmtVND(profile.saving_target_amount)})` : ""}
${profile.spending_habits_note ? `- Thói quen tự mô tả: ${profile.spending_habits_note}` : ""}

=== NĂNG LỰC TÀI CHÍNH THỰC TẾ (CẬP NHẬT TỚI ${financial.vnDateStr}) ===
- Số dư ví hiện tại: ${fmtVND(financial.totalBalance)} | Quỹ dự phòng giữ lại: ${fmtVND(financial.emergencyReserve)} | Tiền khả dụng để chi tiêu: ${fmtVND(financial.usableBalance)}.
- Chu kỳ Safe-to-Spend: Ngày nhận tiền hàng tháng là ngày ${financial.payday} (còn ${financial.daysRemaining} ngày nữa tới kỳ tiếp theo).
- Hạn mức tiêu an toàn hôm nay: ${fmtVND(financial.dailyLimit)}/ngày | Đã tiêu hôm nay: ${fmtVND(financial.todayExpenses)} | Còn lại hôm nay: ${financial.remainingToday >= 0 ? fmtVND(financial.remainingToday) : `Vượt ${fmtVND(Math.abs(financial.remainingToday))}`}.
- Tháng này: Thu ${fmtVND(financial.thisMonthIncome)} | Chi ${fmtVND(financial.thisMonthExpense)}${financial.expenseToIncomeRatio !== null ? ` (đã dùng ${financial.expenseToIncomeRatio}% thu nhập)` : ""}.
- So với tháng trước: Tháng trước thu ${fmtVND(financial.lastMonthIncome)}, chi ${fmtVND(financial.lastMonthExpense)}.
- Cơ cấu 50/30/20 tháng này: Thiết yếu (Needs) ${fmtVND(financial.needsExpense)} (${financial.needsPercent}%) | Mong muốn (Wants) ${fmtVND(financial.wantsExpense)} (${financial.wantsPercent}%).
- Điểm kỷ luật: ${financial.disciplineScore}/100.
- Top danh mục chi tháng này: ${financial.topCategories.length > 0 ? financial.topCategories.map((c) => `${c.label}: ${fmtVND(c.amount)}`).join(", ") : "Chưa phát sinh chi tiêu"}.`;

  if (financial.budgetStatuses.length > 0) {
    prompt += `\n- Tình trạng ngân sách các danh mục:\n  ${financial.budgetStatuses
      .map(
        (b) =>
          `+ ${b.label}: đã tiêu ${fmtVND(b.spent)}/${fmtVND(b.limit)} (${b.percent}%${b.isOver ? " - ĐÃ VƯỢT HẠN MỨC" : `, còn ${fmtVND(b.remaining)}`})`
      )
      .join("\n  ")}`;
  }

  prompt += `\n\n=== PHÂN TÍCH THÓI QUEN CHI TIÊU (30 NGÀY GẦN NHẤT) ===`;
  if (habits.txCount30d === 0) {
    prompt += `\n- Chưa có đủ dữ liệu giao dịch 30 ngày để phân tích thói quen chi tiết.`;
  } else {
    prompt += `\n- Tổng số giao dịch chi trong 30 ngày: ${habits.txCount30d} lần.`;
    if (habits.avgWeekdaySpend > 0 || habits.avgWeekendSpend > 0) {
      prompt += `\n- Nhịp chi theo tuần: Ngày thường trung bình ${fmtVND(habits.avgWeekdaySpend)}/ngày có chi | Cuối tuần (T7-CN) trung bình ${fmtVND(habits.avgWeekendSpend)}/ngày có chi.`;
    }
    if (habits.earlyMonthSum + habits.midMonthSum + habits.lateMonthSum > 0) {
      prompt += `\n- Nhịp chi theo tháng: Đầu tháng (1-10): ${fmtVND(habits.earlyMonthSum)} | Giữa tháng (11-20): ${fmtVND(habits.midMonthSum)} | Cuối tháng (21-31): ${fmtVND(habits.lateMonthSum)}.`;
    }
    if (habits.repeatedItems.length > 0) {
      prompt += `\n- Khoản chi lặp lại thường xuyên: ${habits.repeatedItems
        .map((r) => `"${r.label}" (${r.count} lần, tổng ${fmtVND(r.total)})`)
        .join("; ")}.`;
    }
  }

  if (habits.recentTransactions.length > 0) {
    prompt += `\n- Một số giao dịch gần đây nhất:\n  ${habits.recentTransactions
      .slice(0, 8)
      .map(
        (t) =>
          `[${t.date}] ${t.type === "income" ? "+" : "-"}${fmtVND(t.amount)} (${t.categoryLabel}${t.note ? ` - "${t.note}"` : ""})`
      )
      .join("\n  ")}`;
  }

  if (memories.length > 0) {
    prompt += `\n\n=== TRÍ NHỚ DÀI HẠN VỀ NGƯỜI DÙNG (TỪ CÁC LẦN TRÒ CHUYỆN TRƯỚC) ===\n${memories
      .map(
        (m) =>
          `- [${MEMORY_CATEGORY_LABELS[m.category] || m.category}] ${m.fact}`
      )
      .join("\n")}`;
  }

  if (actionContext && actionContext.trim()) {
    prompt += `\n\n${actionContext.trim()}`;
  }

  return prompt;
}

/**
 * Tự động trích xuất thông tin cá nhân, năng lực tài chính, thói quen, mục tiêu bền vững từ lượt chat.
 * Chạy bất đồng bộ sau khi trả lời để không làm chậm trải nghiệm chat.
 */
async function extractAndSaveMemories(userId, userText, assistantText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") return [];

  const text = String(userText || "").trim();
  // Bỏ qua các câu quá ngắn hoặc chỉ là chào hỏi/cảm ơn đơn thuần
  if (text.length < 15) return [];
  if (/^(chào|hello|hi|ok|oke|cảm ơn|thanks|ừ|à|vâng|dạ)[.!? ]*$/i.test(text)) {
    return [];
  }

  try {
    await ensurePersonalizationTables();
    const [existingRows] = await pool.query(
      "SELECT id, category, fact FROM user_memories WHERE user_id = ? ORDER BY updated_at DESC LIMIT 30",
      [userId]
    );

    const existingList = existingRows
      .map((m) => `- (${m.category}) ${m.fact}`)
      .join("\n");

    const extractorPrompt = `Bạn là bộ trích xuất trí nhớ dài hạn (Long-term Memory Extractor) cho trợ lý tài chính cá nhân.
Nhiệm vụ: Đọc tin nhắn mới của người dùng (kèm phản hồi của trợ lý) và trích xuất CHỈ NHỮNG SỰ THẬT BỀN VỮNG, LÂU DÀI về người dùng (năng lực tài chính, thu nhập cố định/làm thêm, thói quen chi tiêu, mục tiêu tài chính, hoàn cảnh sống, sở thích/ràng buộc cá nhân).

QUY TẮC NGHIÊM NGẶT:
1. KHÔNG trích xuất giao dịch chi tiêu đơn lẻ tức thời đã có trong sổ (ví dụ: "vừa ăn phở 40k", "hôm nay uống trà sữa 30k"). CHỈ trích xuất nếu người dùng nói về thói quen lặp lại, hoàn cảnh hoặc mục tiêu (ví dụ: "mỗi tuần uống trà sữa 4-5 lần", "bố mẹ chu cấp 3 triệu/tháng", "đang tiết kiệm mua laptop", "ở trọ cùng bạn tốn 1.5tr tiền phòng", "không thích nấu ăn sáng").
2. KHÔNG trùng lặp hoặc diễn đạt lại những điều đã có trong TRÍ NHỚ HIỆN TẠI.
3. Mỗi fact phải ngắn gọn dưới 120 ký tự, viết khách quan bằng tiếng Việt (ngôi thứ 3 hoặc mô tả trực tiếp, ví dụ: "Được gia đình chu cấp 3 triệu/tháng").
4. Nếu không có thông tin mới đáng nhớ, trả về mảng rỗng [].

TRÍ NHỚ HIỆN TẠI:
${existingList || "(Chưa có)"}

TIN NHẮN NGƯỜI DÙNG: "${text}"
PHẢN HỒI TRỢ LÝ: "${String(assistantText || "").slice(0, 400)}"

Trả về JSON thuần (KHÔNG markdown) theo schema:
{
  "memories": [
    {
      "category": "financial_capacity" | "habit" | "goal" | "preference" | "context",
      "fact": "<nội dung ngắn gọn>",
      "confidence": 85
    }
  ]
}`;

    const candidateModels = ["gemini-3.5-flash-lite", "gemini-3.6-flash"];
    let rawJson = null;

    for (const model of candidateModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: extractorPrompt }] }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 250,
                responseMimeType: "application/json",
              },
            }),
          }
        );
        const data = await res.json();
        const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (res.ok && candidateText) {
          rawJson = candidateText;
          break;
        }
      } catch (_) {}
    }

    if (!rawJson) return [];

    const cleaned = rawJson
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```\s*$/, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    const items = Array.isArray(parsed.memories) ? parsed.memories.slice(0, 3) : [];
    const validCats = new Set([
      "financial_capacity",
      "habit",
      "goal",
      "preference",
      "context",
    ]);

    const inserted = [];
    for (const item of items) {
      const fact = String(item?.fact || "").trim().slice(0, 450);
      const category = validCats.has(item?.category) ? item.category : "context";
      const confidence = Math.min(
        100,
        Math.max(50, Number(item?.confidence) || 80)
      );
      if (fact.length < 6) continue;

      // Chống trùng lặp đơn giản theo chuỗi chuẩn hóa
      const normalized = fact.toLowerCase();
      const isDuplicate = existingRows.some(
        (m) => m.fact.toLowerCase() === normalized
      );
      if (isDuplicate) continue;

      const [result] = await pool.query(
        "INSERT INTO user_memories (user_id, category, fact, source, confidence) VALUES (?, ?, ?, 'auto', ?)",
        [userId, category, fact, confidence]
      );
      inserted.push({
        id: result.insertId,
        category,
        fact,
        source: "auto",
        confidence,
      });
    }

    // Giới hạn tối đa 50 auto memories gần nhất cho mỗi user
    if (inserted.length > 0) {
      await pool.query(
        `DELETE FROM user_memories
         WHERE user_id = ? AND source = 'auto' AND id NOT IN (
           SELECT id FROM (
             SELECT id FROM user_memories WHERE user_id = ? AND source = 'auto' ORDER BY updated_at DESC, id DESC LIMIT 50
           ) AS keep_ids
         )`,
        [userId, userId]
      );
    }

    return inserted;
  } catch (err) {
    console.warn("Lỗi trích xuất trí nhớ AI:", err.message);
    return [];
  }
}

module.exports = {
  CATEGORY_LABELS,
  MEMORY_CATEGORY_LABELS,
  ensurePersonalizationTables,
  getUserPersonalizationData,
  buildPersonalizedSystemPrompt,
  extractAndSaveMemories,
};
