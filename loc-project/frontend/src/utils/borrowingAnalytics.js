// In-App Analytics (Mục 2.6): Nhận diện & Thống kê khoản Vay mượn
// Phục vụ đánh giá mục tiêu: "Không vay mượn để trang trải chi tiêu thiết yếu"

import { getTodayVN, getMondayOfWeek, addDaysYMD } from "./weeklyReport";

const STORAGE_PREFIX = "edufin_borrowing_analytics_v1_";

export const BORROWING_PURPOSES = {
  need: [
    "Ăn uống hàng ngày",
    "Tiền trọ / Điện nước",
    "Học tập / Tài liệu",
    "Y tế / Khẩn cấp",
    "Đi lại bắt buộc",
  ],
  want: [
    "Mua sắm cá nhân",
    "Ăn vặt / Trà sữa",
    "Giải trí / Đi chơi",
  ],
};

function getEssentialBudgetRatio(budgetPlan) {
  const method = budgetPlan?.method || "method2_60_10_5_5_20";
  const alloc = budgetPlan?.allocations || {};
  if (method === "method1_priority") {
    return (Number(alloc.living) || 70) / 100;
  }
  if (method === "method3_need_want_save") {
    return (Number(alloc.need) || 65) / 100;
  }
  return (Number(alloc.essential) || 60) / 100;
}

function summarizeBorrowingList(txList) {
  let essential_borrowing_count = 0;
  let essential_borrowing_amount = 0;
  let desire_borrowing_count = 0;
  let desire_borrowing_amount = 0;

  for (const t of txList) {
    const isBorrowing = Boolean(t.is_borrowing) || t.category === "borrowing" || t.cat === "borrowing";
    if (!isBorrowing) continue;
    const amt = Math.max(0, Number(t.amount) || 0);
    // Lưu ý: is_repaid KHÔNG làm giảm bộ đếm lịch sử phát sinh vay mượn
    if (t.nature === "want") {
      desire_borrowing_count += 1;
      desire_borrowing_amount += amt;
    } else {
      essential_borrowing_count += 1;
      essential_borrowing_amount += amt;
    }
  }

  return {
    essential_borrowing_count,
    essential_borrowing_amount,
    desire_borrowing_count,
    desire_borrowing_amount,
  };
}

/**
 * Tính toán bộ đếm borrowing_analytics theo tuần hiện tại và tháng hiện tại
 */
export function computeBorrowingAnalytics({ transactions = [], budgetPlan = null }) {
  const todayVN = getTodayVN();
  const monthPrefix = todayVN.slice(0, 7);
  const weekStart = getMondayOfWeek(todayVN);
  const weekEnd = addDaysYMD(weekStart, 6);

  const monthTxs = transactions.filter((t) => {
    const d = String(t.transaction_date || t.date || "").slice(0, 10);
    return d.startsWith(monthPrefix);
  });

  const weekTxs = transactions.filter((t) => {
    const d = String(t.transaction_date || t.date || "").slice(0, 10);
    return d >= weekStart && d <= weekEnd;
  });

  const monthlyStats = summarizeBorrowingList(monthTxs);
  const weeklyStats = summarizeBorrowingList(weekTxs);

  const totalBudget = Math.max(0, Number(budgetPlan?.total_budget) || 0);
  const essentialBudget = Math.round(totalBudget * getEssentialBudgetRatio(budgetPlan));
  const monthlyEssentialExpense = monthTxs
    .filter((t) => {
      if (t.type !== "expense" || t.is_virtual_deduction || t.is_goal_disbursement) return false;
      return t.nature !== "want";
    })
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const essential_positive_balance = essentialBudget - monthlyEssentialExpense >= 0;

  return {
    updated_at: new Date().toISOString(),
    period_month: monthPrefix,
    period_week: weekStart,
    // Chỉ số cốt lõi cấp cao nhất (tháng hiện tại - phục vụ đánh giá cuối tháng & QA)
    essential_borrowing_count: monthlyStats.essential_borrowing_count,
    essential_borrowing_amount: monthlyStats.essential_borrowing_amount,
    desire_borrowing_count: monthlyStats.desire_borrowing_count,
    desire_borrowing_amount: monthlyStats.desire_borrowing_amount,
    essential_positive_balance,
    essential_budget: essentialBudget,
    essential_spent: monthlyEssentialExpense,
    weekly: {
      ...weeklyStats,
      essential_positive_balance,
    },
    monthly: {
      ...monthlyStats,
      essential_positive_balance,
      essential_budget: essentialBudget,
      essential_spent: monthlyEssentialExpense,
    },
  };
}

export function saveBorrowingAnalytics(userId, analytics) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId || "anon"}`, JSON.stringify(analytics));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBorrowingAnalytics(userId) {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId || "anon"}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
