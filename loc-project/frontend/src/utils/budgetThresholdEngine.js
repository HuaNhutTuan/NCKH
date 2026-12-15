// Multi-Tier Budget Threshold Engine (75% - 90% - 100%)
// Đồng bộ với Khấu trừ ảo, Hạn mức ngày và chống spam Web Notification qua Service Worker
import { computeMethodGroupBreakdown, normalizeCatId } from "./budgetMethods";

const ALERTS_STORAGE_PREFIX = "edufin_budget_alerts_v1_";
const ALERT_ENABLED_PREFIX = "edufin_budget_alert_enabled_v1_";

export const THRESHOLD_COLORS = {
  safe: "#1F6F63",       // Xanh rêu (< 75%)
  safeDarkCard: "#4C8C63",
  warning75: "#D97706",  // Vàng hổ phách (75% - <90%)
  danger90: "#EA580C",   // Cam đậm (90% - <100%)
  critical100: "#DC2626", // Đỏ cảnh báo (>= 100%)
};

export function isBudgetAlertEnabled(userId) {
  try {
    const val = localStorage.getItem(`${ALERT_ENABLED_PREFIX}${userId || "anon"}`);
    return val === null ? true : val === "true"; // Mặc định Bật
  } catch {
    return true;
  }
}

export function setBudgetAlertEnabled(userId, enabled) {
  try {
    localStorage.setItem(`${ALERT_ENABLED_PREFIX}${userId || "anon"}`, String(Boolean(enabled)));
  } catch {}
}

export function getAlertStateMap(userId) {
  try {
    const raw = localStorage.getItem(`${ALERTS_STORAGE_PREFIX}${userId || "anon"}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveAlertStateMap(userId, map) {
  try {
    localStorage.setItem(`${ALERTS_STORAGE_PREFIX}${userId || "anon"}`, JSON.stringify(map));
  } catch {}
}

/**
 * Xác định cấp độ ngưỡng, màu sắc và nhãn hiển thị từ usage_percent
 */
export function getThresholdVisual(usagePercent = 0, overAmount = 0, { onDarkCard = false } = {}) {
  const pct = Math.max(0, Number(usagePercent) || 0);
  const rounded = Math.round(pct);

  if (pct >= 100) {
    return {
      tier: 100,
      color: THRESHOLD_COLORS.critical100,
      badgeBg: "rgba(220, 38, 38, 0.14)",
      badgeText: "#DC2626",
      label: overAmount > 0
        ? `Vượt ${Math.round(overAmount).toLocaleString("vi-VN")}đ`
        : "Đã chạm 100%",
      shortLabel: "Đã chạm 100%",
    };
  }
  if (pct >= 90) {
    return {
      tier: 90,
      color: THRESHOLD_COLORS.danger90,
      badgeBg: "rgba(234, 88, 12, 0.14)",
      badgeText: "#EA580C",
      label: `Cảnh báo ${rounded}%`,
      shortLabel: "Cảnh báo 90%",
    };
  }
  if (pct >= 75) {
    return {
      tier: 75,
      color: THRESHOLD_COLORS.warning75,
      badgeBg: "rgba(217, 119, 6, 0.15)",
      badgeText: "#B45309",
      label: `Đã dùng ${rounded}%`,
      shortLabel: "Đã dùng 75%",
    };
  }
  return {
    tier: 0,
    color: onDarkCard ? THRESHOLD_COLORS.safeDarkCard : THRESHOLD_COLORS.safe,
    badgeBg: "rgba(31, 111, 99, 0.1)",
    badgeText: THRESHOLD_COLORS.safe,
    label: `Đã dùng ${rounded}%`,
    shortLabel: `${rounded}%`,
  };
}

/**
 * Tính tỷ lệ % đã sử dụng cho Ngân sách khả dụng tổng kỳ (Actual_Available)
 * và từng danh mục có đặt hạn mức
 */
export function computeBudgetThresholds({
  transactions = [],
  budgets = {},
  budgetPlan = null,
  budgetOverview = null,
  catMetaFn = null,
}) {
  const nowVN = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const monthPrefix = nowVN.slice(0, 7);
  const cycleId = monthPrefix;
  const [yNum, mNum, dNum] = nowVN.split("-").map(Number);
  const daysInMonth = new Date(yNum, mNum, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - dNum + 1);

  let cycleExpenses = 0;
  const byCat = {};

  transactions.forEach((t) => {
    if (t.type !== "expense") return;
    if (t.is_goal_disbursement) return; // Giải ngân Quỹ mục tiêu không kích hoạt cảnh báo vượt ngân sách
    const d = String(t.transaction_date || t.date || "").slice(0, 10);
    if (!d.startsWith(monthPrefix)) return;

    const amt = Number(t.amount) || 0;
    const cid = normalizeCatId(t.cat || t.category || "other");
    byCat[cid] = (byCat[cid] || 0) + amt;

    if (!t.is_virtual_deduction) {
      cycleExpenses += amt;
    }
  });

  const totalBudget = Number(budgetPlan?.total_budget) || Number(budgetOverview?.totalBudget) || 0;
  const savingsAllocated = Number(budgetOverview?.savingsAllocated) || 0;
  const virtualReserved = Number(budgetOverview?.virtualReserved) || 0;
  const availableBeforeSpend = Math.max(0, totalBudget - savingsAllocated - virtualReserved);
  const actualAvailableRemaining = Math.max(0, availableBeforeSpend - cycleExpenses);
  const isVirtualOverBudget = totalBudget > 0 && (savingsAllocated + virtualReserved) > totalBudget;

  let overallUsagePct = 0;
  let overallOverAmount = 0;

  if (totalBudget <= 0) {
    overallUsagePct = 0;
    overallOverAmount = 0;
  } else if (isVirtualOverBudget) {
    overallUsagePct = 100;
    overallOverAmount = Math.max(0, (savingsAllocated + virtualReserved) - totalBudget);
  } else if (availableBeforeSpend <= 0) {
    overallUsagePct = cycleExpenses > 0 ? 100 : 0;
    overallOverAmount = cycleExpenses;
  } else {
    overallUsagePct = (cycleExpenses / availableBeforeSpend) * 100;
    overallOverAmount = Math.max(0, cycleExpenses - availableBeforeSpend);
  }

  const overallScope = {
    scopeId: "overall",
    name: "ngân sách",
    spent: cycleExpenses,
    limit: availableBeforeSpend,
    remaining: actualAvailableRemaining,
    overAmount: overallOverAmount,
    usagePercent: overallUsagePct,
    daysRemaining,
    visual: getThresholdVisual(overallUsagePct, overallOverAmount),
  };

  // Danh mục có đặt trần (hợp nhất từ budgetPlan.category_caps và budgets cũ)
  const mergedCaps = { ...(budgets || {}), ...(budgetPlan?.category_caps || {}) };
  const categoryScopes = Object.entries(mergedCaps)
    .filter(([, limit]) => Number(limit) > 0)
    .map(([catId, limitVal]) => {
      const limit = Number(limitVal);
      const spent = byCat[catId] || 0;
      const usagePercent = limit > 0 ? (spent / limit) * 100 : 100;
      const remaining = Math.max(0, limit - spent);
      const overAmount = Math.max(0, spent - limit);
      const meta = catMetaFn ? catMetaFn(catId) : { label: catId };
      return {
        scopeId: `cat_${catId}`,
        catId,
        name: meta.label || catId,
        spent,
        limit,
        remaining,
        overAmount,
        usagePercent,
        daysRemaining,
        visual: getThresholdVisual(usagePercent, overAmount),
      };
    });

  // Nhóm cha theo phương pháp phân bổ (nếu total_budget > 0)
  const groupScopes = [];
  if (budgetPlan && Number(budgetPlan.total_budget) > 0) {
    const groups = computeMethodGroupBreakdown({
      method: budgetPlan.method,
      totalBudget: budgetPlan.total_budget,
      allocations: budgetPlan.allocations,
      transactions,
      categoryCaps: mergedCaps,
    });
    for (const g of groups) {
      if (g.isSavingsGroup || g.limit <= 0) continue;
      const usagePercent = (g.spent / g.limit) * 100;
      const remaining = Math.max(0, g.limit - g.spent);
      const overAmount = Math.max(0, g.spent - g.limit);
      groupScopes.push({
        scopeId: `group_${g.key}`,
        groupKey: g.key,
        name: `nhóm ${g.label}`,
        spent: g.spent,
        limit: g.limit,
        remaining,
        overAmount,
        usagePercent,
        daysRemaining,
        visual: getThresholdVisual(usagePercent, overAmount),
      });
    }
  }

  return {
    cycleId,
    overall: overallScope,
    categories: categoryScopes,
    groups: groupScopes,
    allScopes: [overallScope, ...groupScopes, ...categoryScopes],
  };
}

/**
 * Đánh giá và chống spam thông báo (Alert Deduplication)
 * - Mỗi ngưỡng chỉ báo 1 lần/chu kỳ/scope
 * - Nếu nhảy vọt qua nhiều ngưỡng (vd 60% -> 94%), đánh dấu cả hit_75 & hit_90 nhưng chỉ bắn 1 thông báo cao nhất (90%)
 * - Reset cờ thông minh khi tỷ lệ thực tế giảm xuống thấp hơn ngưỡng đó
 */
export function evaluateAndDeduplicateAlerts(userId, thresholdResult) {
  if (!thresholdResult || !thresholdResult.cycleId) return [];

  const { cycleId, allScopes } = thresholdResult;
  const fullMap = getAlertStateMap(userId);
  const cycleMap = fullMap[cycleId] ? { ...fullMap[cycleId] } : {};
  const notificationsToSend = [];
  const fmt = (n) => `${Math.round(Number(n) || 0).toLocaleString("vi-VN")}đ`;

  for (const scope of allScopes) {
    const pct = scope.usagePercent;
    const prev = cycleMap[scope.scopeId] || { hit_75: false, hit_90: false, hit_100: false };

    // Reset thông minh nếu người dùng tăng ngân sách hoặc xóa giao dịch làm % giảm xuống dưới ngưỡng
    const next = {
      hit_75: pct >= 75 ? prev.hit_75 : false,
      hit_90: pct >= 90 ? prev.hit_90 : false,
      hit_100: pct >= 100 ? prev.hit_100 : false,
    };

    // Xác định ngưỡng cao nhất mới vượt qua mà chưa từng báo trong chu kỳ
    let highestNewTier = null;
    if (pct >= 100 && !next.hit_100) {
      highestNewTier = 100;
      next.hit_75 = true;
      next.hit_90 = true;
      next.hit_100 = true;
    } else if (pct >= 90 && !next.hit_90) {
      highestNewTier = 90;
      next.hit_75 = true;
      next.hit_90 = true;
    } else if (pct >= 75 && !next.hit_75) {
      highestNewTier = 75;
      next.hit_75 = true;
    }

    if (highestNewTier !== null) {
      const scopeSuffix = scope.scopeId === "overall" ? "ngân sách" : `ngân sách ${scope.name}`;
      if (highestNewTier === 100) {
        notificationsToSend.push({
          scopeId: scope.scopeId,
          tier: 100,
          tag: `edufin-budget-${cycleId}-${scope.scopeId}-100`,
          title: scope.scopeId === "overall" ? "Đã chạm 100% ngân sách!" : `Đã chạm 100% ${scope.name}!`,
          body: "Bạn đã dùng hết hạn mức kỳ này. Hãy dừng mọi khoản chi không thiết yếu ngay.",
        });
      } else if (highestNewTier === 90) {
        notificationsToSend.push({
          scopeId: scope.scopeId,
          tier: 90,
          tag: `edufin-budget-${cycleId}-${scope.scopeId}-90`,
          title: `Cảnh báo: Đã dùng 90% ${scopeSuffix}`,
          body: `Chỉ còn ${fmt(scope.remaining)}. Hãy tạm ngưng các khoản chi Mong muốn trong những ngày tới!`,
        });
      } else if (highestNewTier === 75) {
        notificationsToSend.push({
          scopeId: scope.scopeId,
          tier: 75,
          tag: `edufin-budget-${cycleId}-${scope.scopeId}-75`,
          title: `Đã dùng 75% ${scopeSuffix}`,
          body: `Bạn còn ${fmt(scope.remaining)} cho ${scope.daysRemaining} ngày tới. Cân nhắc giảm chi Mong muốn nhé.`,
        });
      }
    }

    cycleMap[scope.scopeId] = next;
  }

  // Chỉ giữ lại cycle hiện tại để localStorage gọn nhẹ
  saveAlertStateMap(userId, { [cycleId]: cycleMap });
  return notificationsToSend;
}

/**
 * Gửi Web Notification qua Service Worker (hoặc Notification API fallback)
 */
export async function dispatchBudgetAlertNotification(alert) {
  if (!alert || typeof window === "undefined") return false;
  if (!("Notification" in window) || Notification.permission !== "granted") return false;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (reg && reg.active) {
        reg.active.postMessage({
          type: "SHOW_BUDGET_ALERT",
          title: alert.title,
          body: alert.body,
          tag: alert.tag,
        });
        return true;
      }
    }
    new Notification(alert.title, {
      body: alert.body,
      icon: "/tuan_avatar.jpg",
      tag: alert.tag,
    });
    return true;
  } catch {
    return false;
  }
}
