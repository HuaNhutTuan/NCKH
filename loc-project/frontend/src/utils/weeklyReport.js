// Tiện ích tính toán dữ liệu & nhận xét cho Báo cáo tóm tắt tuần (Thứ 2 -> Chủ nhật)

const VN_TZ = "Asia/Ho_Chi_Minh";

/**
 * Chuẩn hóa ngày giao dịch về chuỗi YYYY-MM-DD theo múi giờ Việt Nam
 */
export function normalizeTxDate(dateInput) {
  if (!dateInput) return "";
  if (typeof dateInput === "string") {
    if (dateInput.includes("T")) {
      const d = new Date(dateInput);
      if (!isNaN(d.getTime())) {
        return new Intl.DateTimeFormat("en-CA", { timeZone: VN_TZ }).format(d);
      }
    }
    const m = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  }
  return String(dateInput).slice(0, 10);
}

/**
 * Lấy chuỗi YYYY-MM-DD hôm nay theo giờ Việt Nam
 */
export function getTodayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: VN_TZ }).format(new Date());
}

/**
 * Tạo Date ở 12:00 trưa local từ YYYY-MM-DD để tránh lệch múi giờ khi cộng/trừ ngày
 */
export function parseYMDNoon(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function formatYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysYMD(ymd, days) {
  const dt = parseYMDNoon(ymd);
  dt.setDate(dt.getDate() + days);
  return formatYMD(dt);
}

/**
 * Lấy ngày Thứ Hai (YYYY-MM-DD) của tuần chứa `ymd` (tuần tính từ Thứ 2 đến Chủ nhật)
 */
export function getMondayOfWeek(ymd) {
  const dt = parseYMDNoon(ymd);
  const jsDay = dt.getDay(); // 0 = CN, 1 = T2, ... 6 = T7
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setDate(dt.getDate() + diffToMon);
  return formatYMD(dt);
}

/**
 * Kiểm tra hôm nay theo giờ Việt Nam có phải Thứ Hai không (từ 00:00 sáng Thứ Hai trở đi)
 */
export function isMondayInVN() {
  const todayYMD = getTodayVN();
  const dt = parseYMDNoon(todayYMD);
  return dt.getDay() === 1;
}

/**
 * Lấy week_id của tuần vừa kết thúc (Thứ 2 - Chủ nhật tuần trước)
 */
export function getLastCompletedWeekId() {
  const currentMonday = getMondayOfWeek(getTodayVN());
  return addDaysYMD(currentMonday, -7);
}

/**
 * Định dạng DD/MM từ YYYY-MM-DD
 */
export function formatShortDM(ymd) {
  if (!ymd || ymd.length < 10) return "";
  return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;
}

/**
 * Nhãn khoảng thời gian tuần: ví dụ "01/12 – 07/12"
 */
export function formatWeekRangeVN(mondayYMD) {
  const sundayYMD = addDaysYMD(mondayYMD, 6);
  return `${formatShortDM(mondayYMD)} – ${formatShortDM(sundayYMD)}`;
}

/**
 * Kiểm tra trạng thái đã xác nhận ("Đã nhận") trong localStorage
 */
export function getLocalAck(userId, weekId) {
  try {
    return localStorage.getItem(`edufin_weekly_ack_${userId || "anon"}_${weekId}`) === "true";
  } catch {
    return false;
  }
}

export function setLocalAck(userId, weekId) {
  try {
    localStorage.setItem(`edufin_weekly_ack_${userId || "anon"}_${weekId}`, "true");
  } catch {
    // Bỏ qua lỗi quota
  }
}

export function getLocalInsights(userId, weekId) {
  try {
    const raw = localStorage.getItem(`edufin_weekly_insights_${userId || "anon"}_${weekId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setLocalInsights(userId, weekId, insights) {
  try {
    if (Array.isArray(insights) && insights.length > 0) {
      localStorage.setItem(
        `edufin_weekly_insights_${userId || "anon"}_${weekId}`,
        JSON.stringify(insights)
      );
    }
  } catch {
    // Bỏ qua lỗi quota
  }
}

const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAY_FULL_NAMES = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

const LATTE_KEYWORDS = [
  "trà sữa", "tra sua", "cà phê", "ca phe", "cafe", "coffee", "bạc xỉu",
  "matcha", "trà đào", "ăn vặt", "an vat", "bánh tráng", "snack", "nước ngọt",
  "highlands", "phúc long", "katinat", "mixue", "gong cha", "ship", "grabfood", "shopeefood",
];

/**
 * Phát hiện "khoản chi rò rỉ" (Latte Factor) từ danh sách chi tiêu trong tuần
 */
function detectLatteFactor(expenses, totalExpense) {
  if (!expenses.length || totalExpense <= 0) return null;

  // 1. Ưu tiên nhóm giao dịch khớp từ khóa đồ uống / ăn vặt / ship nhỏ
  const keywordMatches = expenses.filter((t) => {
    const note = (t.note || "").toLowerCase();
    return LATTE_KEYWORDS.some((kw) => note.includes(kw)) && Number(t.amount) <= 120000;
  });

  if (keywordMatches.length >= 2) {
    const sum = keywordMatches.reduce((s, t) => s + Number(t.amount), 0);
    return {
      label: "trà sữa/cà phê & ăn vặt",
      count: keywordMatches.length,
      totalAmount: sum,
      pctOfTotal: Math.round((sum / totalExpense) * 100),
    };
  }

  // 2. Nhóm các khoản chi nhỏ (<= 80.000đ) lặp lại theo từ khóa ghi chú hoặc danh mục
  const smallExpenses = expenses.filter((t) => Number(t.amount) > 0 && Number(t.amount) <= 80000);
  if (smallExpenses.length >= 2) {
    const byNote = {};
    smallExpenses.forEach((t) => {
      const cleanNote = (t.note || "").trim().toLowerCase();
      if (!cleanNote || cleanNote === "(không ghi chú)") return;
      if (!byNote[cleanNote]) byNote[cleanNote] = { label: t.note.trim(), items: [], total: 0 };
      byNote[cleanNote].items.push(t);
      byNote[cleanNote].total += Number(t.amount);
    });

    const repeatedNotes = Object.values(byNote)
      .filter((g) => g.items.length >= 2)
      .sort((a, b) => b.total - a.total);

    if (repeatedNotes.length > 0) {
      const top = repeatedNotes[0];
      return {
        label: top.label.toLowerCase(),
        count: top.items.length,
        totalAmount: top.total,
        pctOfTotal: Math.round((top.total / totalExpense) * 100),
      };
    }

    // Nếu không trùng ghi chú nhưng có >= 3 khoản nhỏ lặt vặt
    if (smallExpenses.length >= 3) {
      const sum = smallExpenses.reduce((s, t) => s + Number(t.amount), 0);
      return {
        label: "các khoản chi nhỏ lặt vặt",
        count: smallExpenses.length,
        totalAmount: sum,
        pctOfTotal: Math.round((sum / totalExpense) * 100),
      };
    }
  }

  return null;
}

/**
 * Tính toàn bộ số liệu cho một tuần (Thứ 2 -> Chủ nhật)
 */
export function computeWeeklyReport(transactions = [], weekMondayYMD, catMetaFn, budgetOverview = null, noSpendDays = []) {
  const todayYMD = getTodayVN();
  const currentMondayYMD = getMondayOfWeek(todayYMD);
  const weekSundayYMD = addDaysYMD(weekMondayYMD, 6);
  const prevMondayYMD = addDaysYMD(weekMondayYMD, -7);
  const prevSundayYMD = addDaysYMD(weekMondayYMD, -1);

  const isCurrentWeek = weekMondayYMD === currentMondayYMD;

  // Lọc giao dịch trong tuần này và tuần trước theo transaction_date (số liệu tài chính)
  const weekTx = [];
  const prevWeekTx = [];
  const loggedDateSet = new Set();

  transactions.forEach((t) => {
    const txD = normalizeTxDate(t.transaction_date || t.date);
    if (txD) {
      if (txD >= weekMondayYMD && txD <= weekSundayYMD) {
        weekTx.push({ ...t, _ymd: txD });
      } else if (txD >= prevMondayYMD && txD <= prevSundayYMD) {
        prevWeekTx.push({ ...t, _ymd: txD });
      }
    }

    // Kỷ luật ghi chép X/7 ngày: chỉ tính theo logged_date (ngày thực tế bấm Lưu)
    const logD = normalizeTxDate(t.logged_date || t.transaction_date || t.date);
    if (logD && logD >= weekMondayYMD && logD <= weekSundayYMD) {
      loggedDateSet.add(logD);
    }
  });

  (noSpendDays || []).forEach((d) => {
    const nd = normalizeTxDate(d);
    if (nd && nd >= weekMondayYMD && nd <= weekSundayYMD) {
      loggedDateSet.add(nd);
    }
  });

  const expenses = weekTx.filter((t) => t.type === "expense");
  const incomes = weekTx.filter((t) => t.type === "income");
  const prevExpenses = prevWeekTx.filter((t) => t.type === "expense");

  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalIncome = incomes.reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevWeekExpense = prevExpenses.reduce((s, t) => s + Number(t.amount || 0), 0);

  let expenseChangePct = null;
  if (prevWeekExpense > 0) {
    expenseChangePct = Math.round(((totalExpense - prevWeekExpense) / prevWeekExpense) * 100);
  }

  // Số ngày đã trôi qua trong tuần (nếu là tuần hiện tại thì tính đến hôm nay, tuần cũ là 7)
  let daysInScope = 7;
  if (isCurrentWeek) {
    const todayNoon = parseYMDNoon(todayYMD);
    const monNoon = parseYMDNoon(weekMondayYMD);
    daysInScope = Math.max(1, Math.min(7, Math.round((todayNoon - monNoon) / 86400000) + 1));
  }
  const dailyAvg = Math.round(totalExpense / daysInScope);

  // Kỷ luật ghi chép: số ngày phân biệt trong logged_date thuộc tuần này
  const recordedDays = loggedDateSet.size;

  // Cân bằng Thiết yếu / Mong muốn
  let needsExpense = 0;
  let wantsExpense = 0;
  expenses.forEach((t) => {
    const amt = Number(t.amount || 0);
    if (t.nature === "want") wantsExpense += amt;
    else needsExpense += amt;
  });
  const needsPct = totalExpense > 0 ? Math.round((needsExpense / totalExpense) * 100) : 0;
  const wantsPct = totalExpense > 0 ? 100 - needsPct : 0;

  // Nhịp chi tiêu 7 ngày (T2 -> CN)
  const dayTotals = Array(7).fill(0);
  const dayDates = Array.from({ length: 7 }, (_, i) => addDaysYMD(weekMondayYMD, i));
  expenses.forEach((t) => {
    const idx = dayDates.indexOf(t._ymd);
    if (idx !== -1) dayTotals[idx] += Number(t.amount || 0);
  });

  const maxDayAmount = Math.max(...dayTotals);
  const dailySeries = dayDates.map((ymd, idx) => ({
    dayLabel: DAY_LABELS[idx],
    fullDayName: DAY_FULL_NAMES[idx],
    dateStr: formatShortDM(ymd),
    ymd,
    amount: dayTotals[idx],
    isMax: maxDayAmount > 0 && dayTotals[idx] === maxDayAmount,
  }));

  const maxDay = maxDayAmount > 0 ? dailySeries.find((d) => d.isMax) : null;

  // Top danh mục tốn tiền nhất (Top 4)
  const byCat = {};
  expenses.forEach((t) => {
    const cid = t.cat || t.category || "other";
    byCat[cid] = (byCat[cid] || 0) + Number(t.amount || 0);
  });

  const topCategories = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id, amount]) => {
      const meta = catMetaFn ? catMetaFn(id) : { label: id, color: "#1F6F63" };
      return {
        id,
        label: meta.label,
        color: meta.color,
        bg: meta.bg,
        iconColor: meta.iconColor,
        Icon: meta.Icon,
        amount,
        pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      };
    });

  // Phát hiện Latte Factor
  const latteFactor = detectLatteFactor(expenses, totalExpense);

  // Thông tin ngân sách khả dụng trong kỳ
  const todayParts = getTodayVN().split("-").map(Number);
  const daysInMonth = new Date(todayParts[0], todayParts[1], 0).getDate();
  const daysRemainingInCycle = Math.max(1, daysInMonth - todayParts[2] + 1);
  const remainingBudget = budgetOverview?.actualAvailable || 0;
  const dailySafeLimit = Math.round(remainingBudget / daysRemainingInCycle);

  return {
    weekId: weekMondayYMD,
    startDate: weekMondayYMD,
    endDate: weekSundayYMD,
    rangeLabel: formatWeekRangeVN(weekMondayYMD),
    isCurrentWeek,
    hasTransactions: weekTx.length > 0,
    txCount: weekTx.length,
    weekTransactions: weekTx,
    recordedDays,
    totalExpense,
    totalIncome,
    prevWeekExpense,
    expenseChangePct,
    dailyAvg,
    daysInScope,
    needsExpense,
    wantsExpense,
    needsPct,
    wantsPct,
    dailySeries,
    maxDay,
    topCategories,
    latteFactor,
    dailySafeLimit,
    daysRemainingInCycle,
    remainingBudget,
  };
}

/**
 * Tạo nhận xét thông minh (Rule-based fallback) tối đa 3 gạch đầu dòng
 */
export function buildRuleBasedInsights(report) {
  const fmt = (n) => `${Math.round(n || 0).toLocaleString("vi-VN")}đ`;
  if (!report || report.totalExpense <= 0) {
    return [
      "Tuần này chưa ghi nhận khoản chi nào — hãy giữ thói quen ghi chép đều đặn nhé!",
      "Mẹo nhỏ: Ghi lại ngay sau khi thanh toán giúp bạn không bỏ sót các khoản lặt vặt.",
      "Đặt mục tiêu ghi chép ít nhất 5/7 ngày trong tuần để kiểm soát dòng tiền tốt hơn.",
    ];
  }

  const bullets = [];

  // 1. Latte Factor
  if (report.latteFactor) {
    bullets.push(
      `Bạn đã chi ${fmt(report.latteFactor.totalAmount)} cho ${report.latteFactor.count} lần ${report.latteFactor.label} — chiếm ${report.latteFactor.pctOfTotal}% tổng chi tuần.`
    );
  } else if (report.topCategories.length > 0) {
    const top = report.topCategories[0];
    bullets.push(
      `Khoản chi lớn nhất tuần là ${top.label} (${fmt(top.amount)}, chiếm ${top.pct}% tổng chi).`
    );
  }

  // 2. Tốc độ tiêu tiền theo chu kỳ tháng
  if (report.dailySafeLimit > 0 && report.dailyAvg > report.dailySafeLimit * 1.15) {
    bullets.push(
      `Tốc độ tiêu ${fmt(report.dailyAvg)}/ngày đang vượt hạn mức an toàn (${fmt(report.dailySafeLimit)}/ngày) — coi chừng cuối tháng hụt tiền nhé!`
    );
  } else if (report.expenseChangePct !== null && report.expenseChangePct > 15) {
    bullets.push(
      `Tổng chi tuần tăng ${report.expenseChangePct}% so với tuần trước; hãy chú ý giữ nhịp chi dưới ${report.dailySafeLimit > 0 ? fmt(report.dailySafeLimit) : fmt(report.dailyAvg)}/ngày.`
    );
  } else {
    bullets.push(
      `Nhịp chi ${fmt(report.dailyAvg)}/ngày đang khá ổn định so với chu kỳ tháng, tiếp tục duy trì nhé.`
    );
  }

  // 3. Gợi ý điều chỉnh cụ thể cho tuần mới
  if (report.wantsPct > 35 && report.maxDay) {
    const suggestedWantCap = Math.max(50000, Math.round((report.wantsExpense * 0.8) / 10000) * 10000);
    bullets.push(
      `Tuần qua chi Mong muốn (${report.wantsPct}%) và ngày ${report.maxDay.fullDayName} hơi cao, tuần mới thử giới hạn khoản Mong muốn dưới ${fmt(suggestedWantCap)} nhé.`
    );
  } else if (report.maxDay) {
    bullets.push(
      `Ngày ${report.maxDay.fullDayName} là đỉnh chi tiêu (${fmt(report.maxDay.amount)}); tuần mới thử đặt hạn mức riêng cho ngày này để tránh vung tay.`
    );
  } else {
    bullets.push(
      `Kỷ luật ghi chép ${report.recordedDays}/7 ngày rất tốt — tuần mới giữ vững thói quen và ưu tiên nhóm Thiết yếu trên 65% nhé.`
    );
  }

  return bullets.slice(0, 3);
}

/**
 * Tính chuỗi ngày ghi chép liên tục (Streak) dựa trên tập ngày phân biệt của logged_date
 */
export function computeLoggingStreak(transactions = []) {
  const loggedSet = new Set();
  transactions.forEach((t) => {
    const d = normalizeTxDate(t.logged_date || t.transaction_date || t.date);
    if (d) loggedSet.add(d);
  });
  if (loggedSet.size === 0) return 0;

  const today = getTodayVN();
  const yesterday = addDaysYMD(today, -1);

  let cursor = loggedSet.has(today) ? today : loggedSet.has(yesterday) ? yesterday : null;
  if (!cursor) return 0;

  let streak = 0;
  while (loggedSet.has(cursor)) {
    streak += 1;
    cursor = addDaysYMD(cursor, -1);
  }
  return streak;
}

/**
 * Lấy danh sách các tuần theo trục thời gian từ trái sang phải (quá khứ -> hiện tại)
 * Các tuần cũ hơn bên trái -> Tuần trước -> Tuần này ở ngoài cùng bên phải
 */
export function getAvailableWeeks(transactions = []) {
  const currentMonday = getMondayOfWeek(getTodayVN());
  const prevMonday = addDaysYMD(currentMonday, -7);

  const weekSet = new Set([currentMonday, prevMonday]);
  // Thêm ít nhất 6 tuần gần nhất để người dùng dễ lướt
  for (let i = 2; i < 6; i++) {
    weekSet.add(addDaysYMD(currentMonday, -7 * i));
  }

  transactions.forEach((t) => {
    const d = normalizeTxDate(t.transaction_date || t.date);
    if (d) {
      weekSet.add(getMondayOfWeek(d));
    }
  });

  return Array.from(weekSet)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((weekId) => {
      const range = formatWeekRangeVN(weekId);
      let shortTag = "";
      if (weekId === currentMonday) {
        shortTag = "Tuần này";
      } else if (weekId === prevMonday) {
        shortTag = "Tuần trước";
      }
      return {
        weekId,
        range,
        shortTag,
        label: shortTag ? `${shortTag} (${range})` : `Tuần ${range}`,
      };
    });
}
