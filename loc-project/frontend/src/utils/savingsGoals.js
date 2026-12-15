// Tiện ích tính toán cho mô hình "Hũ mẹ – Quỹ con" (Savings Goals)

export const GOAL_TEMPLATES = [
  { key: "device", icon: "💻", label: "Thiết bị học tập", defaultName: "Thiết bị học tập" },
  { key: "tuition", icon: "🎓", label: "Học phí / Chứng chỉ", defaultName: "Học phí / Chứng chỉ" },
  { key: "emergency", icon: "🛡️", label: "Quỹ khẩn cấp", defaultName: "Quỹ khẩn cấp" },
  { key: "home", icon: "🏠", label: "Về quê / Du lịch", defaultName: "Về quê / Du lịch" },
  { key: "custom", icon: "🎯", label: "+ Tự đặt tên", defaultName: "" },
];

export function getTodayVNStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function addDaysToDateStr(dateStr, days) {
  const [y, m, d] = String(dateStr || getTodayVNStr()).slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Number(days || 0)));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function diffDays(fromStr, toStr) {
  const [y1, m1, d1] = String(fromStr || "").slice(0, 10).split("-").map(Number);
  const [y2, m2, d2] = String(toStr || "").slice(0, 10).split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function getDaysRemaining(deadlineStr, todayStr = getTodayVNStr()) {
  return Math.max(0, diffDays(todayStr, deadlineStr));
}

export function classifyTermType(daysRemaining) {
  return Number(daysRemaining) <= 180 ? "short" : "medium";
}

/**
 * Tính toán ngược "Nhịp tiết kiệm cần thiết" theo tuần & theo tháng
 */
export function computeSavingPace(remainingAmount, daysRemaining) {
  const rem = Math.max(0, Number(remainingAmount) || 0);
  const days = Math.max(1, Number(daysRemaining) || 0);
  if (rem <= 0) {
    return { weeklyPace: 0, monthlyPace: 0 };
  }
  const weeklyPace = Math.round(rem / (days / 7));
  const monthlyPace = Math.round(rem / (days / 30));
  return { weeklyPace, monthlyPace };
}

/**
 * Tính Huy hiệu "Tốc độ về đích" (Pacing Badge)
 * So sánh % số tiền đã tích lũy với % thời gian đã trôi qua kể từ ngày tạo quỹ
 */
export function computePacingStatus(goal, todayStr = getTodayVNStr()) {
  const target = Math.max(1, Number(goal?.target_amount) || 1);
  const current = Math.max(0, Number(goal?.current_amount) || 0);
  const moneyPct = Math.min(100, (current / target) * 100);

  const createdDate = String(goal?.created_date || todayStr).slice(0, 10);
  const deadline = String(goal?.deadline || todayStr).slice(0, 10);

  const totalDays = Math.max(1, diffDays(createdDate, deadline));
  const elapsedDays = Math.max(0, Math.min(totalDays, diffDays(createdDate, todayStr)));
  const timePct = (elapsedDays / totalDays) * 100;
  const expectedAmountByNow = target * (elapsedDays / totalDays);

  if (current >= target) {
    return {
      moneyPct: 100,
      timePct,
      status: "ahead",
      shortfallAmount: 0,
      label: "Đạt 100% mục tiêu",
    };
  }

  if (moneyPct >= timePct) {
    const isAhead = moneyPct > timePct + 5 || (elapsedDays === 0 && current > 0);
    return {
      moneyPct,
      timePct,
      status: isAhead ? "ahead" : "on_track",
      shortfallAmount: 0,
      label: isAhead ? "Vượt tiến độ" : "Đúng kế hoạch",
    };
  }

  const shortfallAmount = Math.max(1000, Math.ceil(expectedAmountByNow - current));
  return {
    moneyPct,
    timePct,
    status: "behind",
    shortfallAmount,
    label: `Cần bổ sung ${shortfallAmount.toLocaleString("vi-VN")}đ`,
  };
}

/**
 * Tính Cảnh báo đánh đổi (Trade-off Warning) khi chuyển tiền từ Quỹ A sang Quỹ B
 */
export function computeTransferTradeOff(sourceGoal, transferAmount, todayStr = getTodayVNStr()) {
  const amt = Math.max(0, Number(transferAmount) || 0);
  const target = Math.max(1, Number(sourceGoal?.target_amount) || 1);
  const current = Math.max(0, Number(sourceGoal?.current_amount) || 0);
  const daysLeft = Math.max(1, getDaysRemaining(sourceGoal?.deadline, todayStr));

  // Tốc độ tiết kiệm chuẩn của Quỹ A để về đích đúng hạn
  const createdDate = String(sourceGoal?.created_date || todayStr).slice(0, 10);
  const totalDays = Math.max(1, diffDays(createdDate, sourceGoal?.deadline));
  const dailyPace = Math.max(1, target / totalDays, (target - current) / daysLeft);

  const delayDays = Math.max(1, Math.round(amt / dailyPace));
  const delayWeeksRaw = delayDays / 7;
  const delayWeeks = delayWeeksRaw >= 1
    ? Math.round(delayWeeksRaw * 10) / 10
    : Math.round(delayWeeksRaw * 10) / 10;

  let delayLabel;
  if (delayDays >= 7) {
    const roundedWeeks = Math.max(1, Math.round(delayDays / 7));
    delayLabel = `${roundedWeeks} tuần (~${delayDays} ngày)`;
  } else {
    delayLabel = `${delayDays} ngày (~${delayWeeks} tuần)`;
  }

  return {
    delayDays,
    delayWeeks,
    delayLabel,
  };
}
