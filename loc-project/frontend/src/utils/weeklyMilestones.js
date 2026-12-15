// Weekly Milestones Engine (Mục 3.2: Khen thưởng dương khi hoàn thành cột mốc tuần)
import {
  normalizeTxDate,
  getTodayVN,
  addDaysYMD,
  getMondayOfWeek,
  getLastCompletedWeekId,
  formatWeekRangeVN,
} from "./weeklyReport.js";

const MILESTONES_STORAGE_PREFIX = "edufin_weekly_milestones_v1_";
const NO_SPEND_STORAGE_PREFIX = "edufin_no_spend_days_v1_";
const SAVING_ACTIONS_STORAGE_PREFIX = "edufin_saving_action_dates_v1_";
const RESET_EPOCH_STORAGE_PREFIX = "edufin_milestones_reset_epoch_v1_";

export const MILESTONE_DEFINITIONS = [
  {
    id: "logging_discipline",
    title: "Kỷ luật ghi chép",
    shortBadge: "7/7 ngày",
    conditionText: "Ghi ít nhất 1 giao dịch hoặc xác nhận không chi đủ 7/7 ngày",
    affirmation:
      "Bạn đã giữ nhịp quan sát dòng tiền trọn vẹn cả 7 ngày — nền tảng vững chắc của tự do tài chính.",
    toastTitle: "Chạm mốc 7/7 ngày!",
    toastMessage:
      "Chúc mừng! Bạn vừa hoàn thành huy hiệu Kỷ luật ghi chép trọn vẹn 7/7 ngày tuần này.",
    iconName: "CalendarCheck",
  },
  {
    id: "safe_to_spend",
    title: "Vững tay lái Hạn mức",
    shortBadge: "Trong Safe-to-Spend",
    conditionText: "Tổng chi tuần & từng ngày không vượt Safe-to-Spend (0 ngày vượt)",
    affirmation:
      "Bạn đã điều hướng chi tiêu chuẩn xác với 0 ngày vượt hạn mức Safe-to-Spend.",
    toastTitle: "Vững tay lái Hạn mức!",
    toastMessage:
      "Tuyệt vời! Bạn đã giữ chi tiêu tuần trong Safe-to-Spend với 0 ngày vượt hạn mức.",
    iconName: "ShieldCheck",
  },
  {
    id: "positive_week",
    title: "Bản lĩnh giữ tiền",
    shortBadge: "Tuần Dương",
    conditionText: "Cuối tuần còn dư hạn mức hoặc tổng tiền giữ lại trong tuần > 0đ",
    affirmation:
      "Bạn đã ưu tiên giữ tiền cho tương lai thay vì chi tiêu cảm tính.",
    toastTitle: "Tuần Dương rực rỡ!",
    toastMessage:
      "Xuất sắc! Bạn đã chinh phục huy hiệu Bản lĩnh giữ tiền (Tuần Dương).",
    iconName: "Wallet",
  },
  {
    id: "controlled_wants",
    title: "Phanh đúng lúc",
    shortBadge: "Kiểm soát Mong muốn",
    conditionText: "Chi Mong muốn < 25% tổng chi tuần hoặc 2 ngày liền không chi Mong muốn",
    affirmation:
      "Bạn biết dừng đúng lúc trước chi tiêu cảm xúc để ưu tiên điều thật sự cần thiết.",
    toastTitle: "Phanh đúng lúc!",
    toastMessage:
      "Đỉnh cao tự chủ! Bạn vừa mở khóa huy hiệu Kiểm soát Mong muốn.",
    iconName: "Scale",
  },
  {
    id: "active_saving",
    title: "Tích lũy chủ động",
    shortBadge: "Hoàn thành nhịp Tiết kiệm",
    conditionText: "Thực hiện ít nhất 1 lần nạp Hũ tiết kiệm hoặc Quỹ mục tiêu trong tuần",
    affirmation:
      "Bạn đã trả cho bản thân trước (Pay Yourself First) để xây dựng sự an tâm dài lâu.",
    toastTitle: "Hoàn thành nhịp Tiết kiệm!",
    toastMessage:
      "Tuyệt đỉnh! Bạn đã đạt huy hiệu Tích lũy chủ động tuần này.",
    iconName: "PiggyBank",
  },
];

export const MILESTONE_BY_ID = Object.fromEntries(
  MILESTONE_DEFINITIONS.map((m) => [m.id, m])
);

// ── LocalStorage Persistence Helpers ──────────────────────────────────────────

export function loadLocalMilestones(userId) {
  try {
    const raw = localStorage.getItem(`${MILESTONES_STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalMilestones(userId, map) {
  try {
    localStorage.setItem(
      `${MILESTONES_STORAGE_PREFIX}${userId || "anon"}`,
      JSON.stringify(map || {})
    );
  } catch {}
}

export function loadLocalNoSpendDays(userId) {
  try {
    const raw = localStorage.getItem(`${NO_SPEND_STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalNoSpendDays(userId, days) {
  try {
    localStorage.setItem(
      `${NO_SPEND_STORAGE_PREFIX}${userId || "anon"}`,
      JSON.stringify([...new Set(days || [])])
    );
  } catch {}
}

export function loadLocalSavingActionDates(userId) {
  try {
    const raw = localStorage.getItem(`${SAVING_ACTIONS_STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalSavingActionDates(userId, dates) {
  try {
    localStorage.setItem(
      `${SAVING_ACTIONS_STORAGE_PREFIX}${userId || "anon"}`,
      JSON.stringify([...new Set(dates || [])])
    );
  } catch {}
}

export function loadResetEpoch(userId) {
  try {
    const raw = localStorage.getItem(`${RESET_EPOCH_STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveResetEpoch(userId, epochObjOrNull) {
  try {
    const key = `${RESET_EPOCH_STORAGE_PREFIX}${userId || "anon"}`;
    if (!epochObjOrNull) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(epochObjOrNull));
  } catch {}
}

export function buildMilestoneDataSignature({
  transactions = [],
  noSpendDays = [],
  savingsJar = null,
  savingActionDates = [],
}) {
  const txLatestId = transactions?.[0]?.id || 0;
  const jarLen = Array.isArray(savingsJar?.history) ? savingsJar.history.length : 0;
  const jarBal = Number(savingsJar?.balance) || 0;
  return `${transactions.length}:${txLatestId}:${jarLen}:${jarBal}:${(noSpendDays || []).length}:${(savingActionDates || []).length}`;
}

export function clearAllLocalMilestoneData(userId) {
  try {
    localStorage.removeItem(`${MILESTONES_STORAGE_PREFIX}${userId || "anon"}`);
  } catch {}
}

// ── Safe-to-Spend Daily Limit Helper ──────────────────────────────────────────

export function resolveDailySafeLimitForWeek(weekMondayYMD, budgetOverview = null, budgets = {}) {
  const [y, m] = weekMondayYMD.split("-").map(Number);
  const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;

  const availBeforeSpend = Number(budgetOverview?.availableBeforeSpend) || 0;
  if (availBeforeSpend > 0) {
    return Math.round(availBeforeSpend / daysInMonth);
  }

  const totalCategoryCaps = Object.values(budgets || {}).reduce(
    (sum, val) => sum + Math.max(0, Number(val) || 0),
    0
  );
  if (totalCategoryCaps > 0) {
    return Math.round(totalCategoryCaps / daysInMonth);
  }

  const fallbackDaily = Number(budgetOverview?.dailySafeLimit) || 0;
  return Math.max(0, Math.round(fallbackDaily));
}

// ── Core 5-Milestone Evaluator for a Single Week (Mon 00:00 -> Sun 23:59) ─────

export function evaluateWeekMilestones({
  weekId,
  transactions = [],
  noSpendDays = [],
  savingsJar = null,
  savingActionDates = [],
  budgetOverview = null,
  budgets = {},
  existingWeekRecord = null,
  todayYMD = getTodayVN(),
}) {
  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysYMD(weekId, i));
  const weekStartYMD = weekDays[0];
  const weekEndYMD = weekDays[6];
  const currentWeekId = getMondayOfWeek(todayYMD);
  const isCurrentWeek = weekId === currentWeekId;
  const isWeekEnded = weekEndYMD < todayYMD;
  const todayIdx = weekDays.indexOf(todayYMD);
  const daysElapsed = isWeekEnded ? 7 : isCurrentWeek && todayIdx >= 0 ? todayIdx + 1 : weekStartYMD <= todayYMD ? 7 : 0;
  const elapsedDays = weekDays.slice(0, Math.max(0, daysElapsed));

  const noSpendSet = new Set((noSpendDays || []).map((d) => normalizeTxDate(d)).filter(Boolean));
  const savingActionSet = new Set((savingActionDates || []).map((d) => normalizeTxDate(d)).filter(Boolean));

  const loggedDateSet = new Set();
  const dayExpenseMap = {};
  const dayWantExpenseMap = {};
  let totalRegularExpense = 0;
  let totalIncome = 0;
  let wantsExpense = 0;
  let weekTxCount = 0;

  transactions.forEach((t) => {
    const txD = normalizeTxDate(t.transaction_date || t.date);
    const logD = normalizeTxDate(t.logged_date || t.transaction_date || t.date);

    if (logD && logD >= weekStartYMD && logD <= weekEndYMD) {
      loggedDateSet.add(logD);
    }

    if (txD && txD >= weekStartYMD && txD <= weekEndYMD) {
      weekTxCount += 1;
      const amt = Number(t.amount) || 0;
      if (t.type === "income") {
        totalIncome += amt;
      } else if (t.type === "expense" && !t.is_virtual_deduction && !t.is_goal_disbursement) {
        totalRegularExpense += amt;
        dayExpenseMap[txD] = (dayExpenseMap[txD] || 0) + amt;
        if (t.nature === "want") {
          wantsExpense += amt;
          dayWantExpenseMap[txD] = (dayWantExpenseMap[txD] || 0) + amt;
        }
      }
    }
  });

  // 1. Kỷ luật ghi chép (7/7 ngày): giao dịch ghi nhận hoặc xác nhận không chi tiêu mỗi ngày
  const recordedDaysSet = new Set();
  weekDays.forEach((d) => {
    if (loggedDateSet.has(d) || noSpendSet.has(d)) {
      recordedDaysSet.add(d);
    }
  });
  const recordedDays = recordedDaysSet.size;

  // 5. Tích lũy chủ động: kiểm tra nạp Hũ tiết kiệm hoặc nạp Quỹ mục tiêu trong tuần
  const jarHistory = Array.isArray(savingsJar?.history) ? savingsJar.history : [];
  let jarDepositedInWeek = 0;
  jarHistory.forEach((h) => {
    if (h?.type !== "deposit") return;
    const d = normalizeTxDate(h.created_at);
    if (d && d >= weekStartYMD && d <= weekEndYMD) {
      jarDepositedInWeek += Number(h.amount) || 0;
    }
  });
  let hasSavingActionInWeek = jarDepositedInWeek > 0;
  for (const d of savingActionSet) {
    if (d >= weekStartYMD && d <= weekEndYMD) {
      hasSavingActionInWeek = true;
      break;
    }
  }

  const hasActivity = weekTxCount > 0 || recordedDays > 0 || hasSavingActionInWeek;

  // 2. Vững tay lái Hạn mức (Trong Safe-to-Spend)
  const dailySafeLimit = resolveDailySafeLimitForWeek(weekId, budgetOverview, budgets);
  const weeklySafeLimit = dailySafeLimit * 7;
  let overLimitDays = 0;
  if (dailySafeLimit > 0) {
    weekDays.forEach((d) => {
      if ((dayExpenseMap[d] || 0) > dailySafeLimit) {
        overLimitDays += 1;
      }
    });
  }
  const withinSafeLimit =
    hasActivity &&
    dailySafeLimit > 0 &&
    totalRegularExpense <= weeklySafeLimit &&
    overLimitDays === 0;
  const canFinalizeWeeklyOutcome = isWeekEnded || todayYMD === weekEndYMD || recordedDays >= 7;
  const safeToSpendUnlocked = canFinalizeWeeklyOutcome && withinSafeLimit;

  // 3. Bản lĩnh giữ tiền (Tuần Dương)
  const netRetained = totalIncome - totalRegularExpense;
  const remainingWeeklyBudget = weeklySafeLimit > 0 ? weeklySafeLimit - totalRegularExpense : 0;
  const positiveWeekMet =
    hasActivity &&
    ((weeklySafeLimit > 0 && remainingWeeklyBudget > 0) ||
      netRetained > 0 ||
      jarDepositedInWeek > 0);
  const positiveWeekUnlocked = canFinalizeWeeklyOutcome && positiveWeekMet;

  // 4. Phanh đúng lúc (Kiểm soát Mong muốn)
  const wantsPct = totalRegularExpense > 0 ? (wantsExpense / totalRegularExpense) * 100 : 0;
  let consecutiveNoWant = 0;
  let maxConsecutiveNoWant = 0;
  elapsedDays.forEach((d) => {
    if ((dayWantExpenseMap[d] || 0) === 0) {
      consecutiveNoWant += 1;
      if (consecutiveNoWant > maxConsecutiveNoWant) {
        maxConsecutiveNoWant = consecutiveNoWant;
      }
    } else {
      consecutiveNoWant = 0;
    }
  });
  const controlledWantsByPct =
    totalRegularExpense > 0 &&
    wantsPct < 25 &&
    (canFinalizeWeeklyOutcome || (wantsExpense === 0 && daysElapsed >= 3));
  const controlledWantsByStreak = hasActivity && maxConsecutiveNoWant >= 2;
  const controlledWantsUnlocked = hasActivity && (controlledWantsByPct || controlledWantsByStreak);

  // Build normalized milestone entries while preserving simulated & notified flags
  const prevMilestones = existingWeekRecord?.milestones || {};
  const nowIso = new Date().toISOString();

  const rawResults = {
    logging_discipline: {
      unlocked: recordedDays >= 7,
      progress_value: recordedDays,
      progress_target: 7,
    },
    safe_to_spend: {
      unlocked: safeToSpendUnlocked,
      progress_value: withinSafeLimit ? Math.max(0, weeklySafeLimit - totalRegularExpense) : 0,
      progress_target: weeklySafeLimit,
    },
    positive_week: {
      unlocked: positiveWeekUnlocked,
      progress_value: Math.max(0, Math.round(Math.max(remainingWeeklyBudget, netRetained, jarDepositedInWeek))),
      progress_target: 1,
    },
    controlled_wants: {
      unlocked: controlledWantsUnlocked,
      progress_value: maxConsecutiveNoWant,
      progress_target: 2,
    },
    active_saving: {
      unlocked: hasSavingActionInWeek || Boolean(prevMilestones.active_saving?.unlocked),
      progress_value: hasSavingActionInWeek || prevMilestones.active_saving?.unlocked ? 1 : 0,
      progress_target: 1,
    },
  };

  const milestones = {};
  MILESTONE_DEFINITIONS.forEach((def) => {
    const prev = prevMilestones[def.id];
    const computed = rawResults[def.id];
    const keepSimulated = Boolean(prev?.is_simulated && prev?.unlocked);
    const unlocked = keepSimulated ? true : Boolean(computed.unlocked);
    milestones[def.id] = {
      id: def.id,
      unlocked,
      unlocked_at: unlocked ? prev?.unlocked_at || nowIso : null,
      notified: Boolean(prev?.notified),
      progress_value: keepSimulated ? computed.progress_target || 1 : computed.progress_value,
      progress_target: computed.progress_target,
      is_simulated: keepSimulated,
    };
  });

  return {
    week_id: weekId,
    range_label: formatWeekRangeVN(weekId),
    milestones,
    metrics: {
      recordedDays,
      dailySafeLimit,
      weeklySafeLimit,
      totalRegularExpense,
      overLimitDays,
      wantsPct: Math.round(wantsPct),
      maxConsecutiveNoWant,
      jarDepositedInWeek,
      netRetained,
    },
  };
}

/**
 * Đánh giá tất cả các tuần liên quan và trả về:
 * - nextMap: bản đồ weekly_milestones đầy đủ theo week_id
 * - newlyUnlockedForToast: danh sách huy hiệu mới mở khóa trong tuần hiện tại chưa từng notified
 * - changedItems: danh sách các record thay đổi để đồng bộ lên backend
 */
export function evaluateAllWeeklyMilestones({
  transactions = [],
  noSpendDays = [],
  savingsJar = null,
  savingActionDates = [],
  budgetOverview = null,
  budgets = {},
  existingMap = {},
  resetEpoch = null,
  todayYMD = getTodayVN(),
}) {
  const currentWeekId = getMondayOfWeek(todayYMD);
  const lastCompletedWeekId = getLastCompletedWeekId();

  const weekIdSet = new Set([currentWeekId, lastCompletedWeekId]);
  Object.keys(existingMap || {}).forEach((wid) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(wid)) weekIdSet.add(wid);
  });
  transactions.forEach((t) => {
    const d = normalizeTxDate(t.transaction_date || t.date || t.logged_date);
    if (d) weekIdSet.add(getMondayOfWeek(d));
  });
  (noSpendDays || []).forEach((d) => {
    const nd = normalizeTxDate(d);
    if (nd) weekIdSet.add(getMondayOfWeek(nd));
  });
  (savingActionDates || []).forEach((d) => {
    const nd = normalizeTxDate(d);
    if (nd) weekIdSet.add(getMondayOfWeek(nd));
  });
  (savingsJar?.history || []).forEach((h) => {
    if (h?.type === "deposit") {
      const nd = normalizeTxDate(h.created_at);
      if (nd) weekIdSet.add(getMondayOfWeek(nd));
    }
  });

  const nextMap = {};
  const newlyUnlockedForToast = [];
  const changedItems = [];

  const sortedWeekIds = Array.from(weekIdSet).sort();
  const currentSig = buildMilestoneDataSignature({
    transactions,
    noSpendDays,
    savingsJar,
    savingActionDates,
  });

  for (const weekId of sortedWeekIds) {
    const existingRec = existingMap?.[weekId] || null;
    const weekEndYMD = addDaysYMD(weekId, 6);

    // Nếu người dùng vừa bấm "Reset tủ huy hiệu", giữ nguyên trạng thái trống cho các tuần cũ
    // và cho tuần hiện tại cho đến khi có thao tác dữ liệu mới
    const hasSimulated = Object.values(existingRec?.milestones || {}).some((m) => m?.is_simulated && m?.unlocked);
    if (resetEpoch && !hasSimulated) {
      if (resetEpoch.date && weekEndYMD < resetEpoch.date) {
        if (existingRec) nextMap[weekId] = existingRec;
        continue;
      }
      if (weekId === currentWeekId && resetEpoch.sig && resetEpoch.sig === currentSig) {
        if (existingRec) nextMap[weekId] = existingRec;
        continue;
      }
    }

    const evaluated = evaluateWeekMilestones({
      weekId,
      transactions,
      noSpendDays,
      savingsJar,
      savingActionDates,
      budgetOverview,
      budgets,
      existingWeekRecord: existingRec,
      todayYMD,
    });

    // Sau khi reset ở tuần hiện tại, giữ nguyên trạng thái reset nếu không có thay đổi mới
    const nextMilestones = { ...evaluated.milestones };

    for (const def of MILESTONE_DEFINITIONS) {
      const prevM = existingRec?.milestones?.[def.id];
      const nextM = nextMilestones[def.id];

      // Điểm chạm 3: Chỉ bắn Instant Toast khi cột mốc của tuần hiện tại vừa mở khóa & chưa notified
      if (weekId === currentWeekId && nextM.unlocked && !nextM.notified) {
        newlyUnlockedForToast.push({
          weekId,
          milestone: def,
          state: nextM,
        });
        nextMilestones[def.id] = {
          ...nextM,
          notified: true,
        };
      }

      const finalM = nextMilestones[def.id];
      if (
        !prevM ||
        prevM.unlocked !== finalM.unlocked ||
        prevM.notified !== finalM.notified ||
        prevM.is_simulated !== finalM.is_simulated
      ) {
        changedItems.push({
          week_id: weekId,
          milestone_key: def.id,
          unlocked: finalM.unlocked,
          unlocked_at: finalM.unlocked_at,
          notified: finalM.notified,
          progress_value: finalM.progress_value,
          progress_target: finalM.progress_target,
          is_simulated: finalM.is_simulated,
        });
      }
    }

    nextMap[weekId] = {
      week_id: weekId,
      range_label: evaluated.range_label,
      milestones: nextMilestones,
      metrics: evaluated.metrics,
    };
  }

  return {
    nextMap,
    newlyUnlockedForToast,
    changedItems,
  };
}

/**
 * Tạo dữ liệu giả lập mở khóa cả 5 huy hiệu cho tuần mục tiêu (dùng trong TesterSandbox)
 */
export function buildSimulatedFullWeekRecord(weekId) {
  const nowIso = new Date().toISOString();
  const milestones = {};
  MILESTONE_DEFINITIONS.forEach((def) => {
    milestones[def.id] = {
      id: def.id,
      unlocked: true,
      unlocked_at: nowIso,
      notified: true,
      progress_value: def.id === "logging_discipline" ? 7 : 1,
      progress_target: def.id === "logging_discipline" ? 7 : 1,
      is_simulated: true,
    };
  });
  return {
    week_id: weekId,
    range_label: formatWeekRangeVN(weekId),
    milestones,
  };
}

/**
 * Thống kê tổng quan Tủ Huy hiệu & Chuỗi tuần thành công (Weekly Win Streak)
 */
export function computeMilestoneCabinetStats(
  weeklyMilestonesMap = {},
  currentWeekId = getMondayOfWeek(getTodayVN()),
  lastCompletedWeekId = getLastCompletedWeekId()
) {
  const earnedCountByBadge = {};
  MILESTONE_DEFINITIONS.forEach((d) => {
    earnedCountByBadge[d.id] = 0;
  });

  let totalEarnedCount = 0;
  const weeksWithWin = new Set();

  Object.entries(weeklyMilestonesMap || {}).forEach(([weekId, rec]) => {
    const ms = rec?.milestones || {};
    let weekHasWin = false;
    MILESTONE_DEFINITIONS.forEach((def) => {
      if (ms[def.id]?.unlocked) {
        earnedCountByBadge[def.id] += 1;
        totalEarnedCount += 1;
        weekHasWin = true;
      }
    });
    if (weekHasWin) weeksWithWin.add(weekId);
  });

  // Weekly Win Streak: chuỗi tuần liên tiếp có ít nhất 1 huy hiệu
  let weeklyWinStreak = 0;
  let cursor = weeksWithWin.has(currentWeekId)
    ? currentWeekId
    : weeksWithWin.has(lastCompletedWeekId)
      ? lastCompletedWeekId
      : null;

  while (cursor && weeksWithWin.has(cursor) && weeklyWinStreak < 104) {
    weeklyWinStreak += 1;
    cursor = addDaysYMD(cursor, -7);
  }

  const currentWeekRecord = weeklyMilestonesMap?.[currentWeekId] || null;
  const currentWeekUnlockedCount = MILESTONE_DEFINITIONS.filter(
    (d) => currentWeekRecord?.milestones?.[d.id]?.unlocked
  ).length;

  const uniqueUnlockedCount = MILESTONE_DEFINITIONS.filter(
    (d) => (earnedCountByBadge[d.id] || 0) > 0
  ).length;

  return {
    totalEarnedCount,
    uniqueUnlockedCount,
    weeklyWinStreak,
    currentWeekUnlockedCount,
    earnedCountByBadge,
    currentWeekRecord,
  };
}

/**
 * Thông điệp "Khởi động tuần mới" tích cực khi tuần qua chưa mở khóa huy hiệu nào (Điểm chạm 1)
 */
export function getNewWeekStarterGoal(report, currentWeekMetrics = null) {
  const recorded = currentWeekMetrics?.recordedDays ?? report?.recordedDays ?? 0;
  if (recorded < 3) {
    return "Tuần này thử chinh phục mốc 3 ngày ghi chép liên tiếp nhé!";
  }
  if (recorded < 7) {
    return "Bạn đã ghi chép khá đều — tuần này thử giữ nhịp trọn 7/7 ngày hoặc trích 1 khoản nhỏ vào Hũ tiết kiệm nhé!";
  }
  return "Tuần mới thử đặt mục tiêu 2 ngày liên tiếp không chi khoản Mong muốn hoặc nạp thêm vào Hũ tiết kiệm nhé!";
}
