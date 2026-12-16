// Data-Driven Progressive Profiling: ai_user_profile + ProfileAggregator + buildPersonalizedSystemContext

const STORAGE_PREFIX = "edufin_ai_user_profile_v1_";
const STALE_THRESHOLD_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_MEMORY_CHIPS = 8;
const MAX_CUSTOM_NOTE_LEN = 150;

export const AI_TONE_OPTIONS = [
  { id: "gentle", label: "Nhẹ nhàng" },
  { id: "practical", label: "Thực tế" },
  { id: "strict", label: "Kỷ luật" },
];

export function createDefaultAiUserProfile() {
  return {
    auto_learn_enabled: true,
    ai_tone: "practical", // "gentle" | "practical" | "strict"
    user_custom_note: "",
    derived_signals: {
      // (1) HabitSchedulerAI
      peak_logging_hours: [],
      current_streak: 0,
      notification_fatigue: false,
      // (2) Báo cáo tuần
      top_leak_category: null,
      highest_spend_day: null,
      needs_wants_ratio: "50/50",
      weekly_spend_trend: "stable", // "up" | "down" | "stable"
      // (3) Khấu trừ ảo
      living_context: "unknown", // "rent" | "dorm" | "family" | "unknown"
      total_fixed_commitments: 0,
      upcoming_due_days: [],
      on_time_bill_rate: 100,
      // (4) Cảnh báo đa ngưỡng
      current_budget_tier: "safe", // "safe" | "75" | "90" | "100"
      frequently_exceeded_categories: [],
      friction_override_count: 0,
      // (5) Ngân sách & Hũ tiết kiệm
      active_budget_method: "60/10/5/5/20",
      priority_wishlist: [],
      savings_jar_balance: 0,
      income_saving_habit: "unknown", // "full" | "reduced" | "skipped" | "unknown"
    },
    chat_facts: {
      income_stability: "unknown", // "fixed" | "irregular" | "mixed" | "unknown"
      primary_goal_focus: null,
      spending_context_notes: [],
    },
    memory_chips: [],
    dismissed_memory_keys: [],
    micro_profiling_meta: {
      last_asked_at: null,
      asked_topic_keys: [],
      skipped_topic_keys: [],
    },
    last_synced_at: null,
  };
}

export function normalizeAiUserProfile(raw) {
  const def = createDefaultAiUserProfile();
  if (!raw || typeof raw !== "object") return def;

  const validTones = new Set(["gentle", "practical", "strict"]);
  const ds = raw.derived_signals || {};
  const cf = raw.chat_facts || {};
  const mp = raw.micro_profiling_meta || {};

  return {
    auto_learn_enabled: raw.auto_learn_enabled !== false,
    ai_tone: validTones.has(raw.ai_tone) ? raw.ai_tone : "practical",
    user_custom_note: String(raw.user_custom_note || "").slice(0, MAX_CUSTOM_NOTE_LEN),
    derived_signals: {
      peak_logging_hours: Array.isArray(ds.peak_logging_hours) ? ds.peak_logging_hours.slice(0, 3) : [],
      current_streak: Math.max(0, Number(ds.current_streak) || 0),
      notification_fatigue: Boolean(ds.notification_fatigue),
      top_leak_category: ds.top_leak_category ? String(ds.top_leak_category) : null,
      highest_spend_day: ds.highest_spend_day ? String(ds.highest_spend_day) : null,
      needs_wants_ratio: String(ds.needs_wants_ratio || "50/50"),
      weekly_spend_trend: ["up", "down", "stable"].includes(ds.weekly_spend_trend)
        ? ds.weekly_spend_trend
        : "stable",
      living_context: ["rent", "dorm", "family", "unknown"].includes(ds.living_context)
        ? ds.living_context
        : "unknown",
      total_fixed_commitments: Math.max(0, Number(ds.total_fixed_commitments) || 0),
      upcoming_due_days: Array.isArray(ds.upcoming_due_days) ? ds.upcoming_due_days.slice(0, 3) : [],
      on_time_bill_rate: Math.min(100, Math.max(0, Number(ds.on_time_bill_rate ?? 100))),
      current_budget_tier: ["safe", "75", "90", "100"].includes(ds.current_budget_tier)
        ? ds.current_budget_tier
        : "safe",
      frequently_exceeded_categories: Array.isArray(ds.frequently_exceeded_categories)
        ? ds.frequently_exceeded_categories.slice(0, 4)
        : [],
      friction_override_count: Math.max(0, Number(ds.friction_override_count) || 0),
      active_budget_method: String(ds.active_budget_method || "60/10/5/5/20"),
      priority_wishlist: Array.isArray(ds.priority_wishlist) ? ds.priority_wishlist.slice(0, 3) : [],
      savings_jar_balance: Math.max(0, Number(ds.savings_jar_balance) || 0),
      income_saving_habit: ["full", "reduced", "skipped", "unknown"].includes(ds.income_saving_habit)
        ? ds.income_saving_habit
        : "unknown",
    },
    chat_facts: {
      income_stability: ["fixed", "irregular", "mixed", "unknown"].includes(cf.income_stability)
        ? cf.income_stability
        : "unknown",
      primary_goal_focus: cf.primary_goal_focus ? String(cf.primary_goal_focus).slice(0, 60) : null,
      spending_context_notes: Array.isArray(cf.spending_context_notes)
        ? cf.spending_context_notes.map((s) => String(s).slice(0, 80)).slice(0, 3)
        : [],
    },
    memory_chips: Array.isArray(raw.memory_chips) ? raw.memory_chips.slice(0, MAX_MEMORY_CHIPS) : [],
    dismissed_memory_keys: Array.isArray(raw.dismissed_memory_keys)
      ? [...new Set(raw.dismissed_memory_keys.map(String))]
      : [],
    micro_profiling_meta: {
      last_asked_at: mp.last_asked_at ? Number(mp.last_asked_at) : null,
      asked_topic_keys: Array.isArray(mp.asked_topic_keys) ? mp.asked_topic_keys : [],
      skipped_topic_keys: Array.isArray(mp.skipped_topic_keys) ? mp.skipped_topic_keys : [],
    },
    ...(raw.learning_and_jite_analytics && typeof raw.learning_and_jite_analytics === "object"
      ? { learning_and_jite_analytics: raw.learning_and_jite_analytics }
      : {}),
    last_synced_at: raw.last_synced_at ? Number(raw.last_synced_at) : null,
  };
}

export function loadAiUserProfile(userId) {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return createDefaultAiUserProfile();
    return normalizeAiUserProfile(JSON.parse(raw));
  } catch {
    return createDefaultAiUserProfile();
  }
}

export function saveAiUserProfile(userId, profile) {
  const normalized = normalizeAiUserProfile(profile);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId || "anon"}`, JSON.stringify(normalized));
  } catch {}
  return normalized;
}

export function isProfileStale(profile) {
  if (!profile?.last_synced_at) return true;
  return Date.now() - Number(profile.last_synced_at) > STALE_THRESHOLD_MS;
}

/**
 * Helper: upsert a memory chip while respecting dismissed_memory_keys and 8-chip limit
 */
export function upsertMemoryChip(profile, { key, label, source = "feature" }) {
  const cleanKey = String(key || "").trim();
  const cleanLabel = String(label || "").trim();
  if (!cleanKey || !cleanLabel) return profile;

  const dismissed = new Set(profile.dismissed_memory_keys || []);
  if (dismissed.has(cleanKey)) return profile;

  const now = Date.now();
  const existing = (profile.memory_chips || []).filter((c) => c.key !== cleanKey);
  const newChip = {
    id: `chip_${cleanKey}`,
    key: cleanKey,
    label: cleanLabel,
    source,
    updated_at: now,
  };

  // Prioritize chat & behavior chips, keep feature chips up to MAX_MEMORY_CHIPS
  const merged = [newChip, ...existing].slice(0, MAX_MEMORY_CHIPS);
  return { ...profile, memory_chips: merged };
}

export function dismissMemoryChip(profile, chipKey) {
  const dismissed = new Set(profile.dismissed_memory_keys || []);
  dismissed.add(chipKey);
  return {
    ...profile,
    memory_chips: (profile.memory_chips || []).filter((c) => c.key !== chipKey),
    dismissed_memory_keys: [...dismissed],
  };
}

export function resetAiMemory(profile) {
  return {
    ...profile,
    chat_facts: {
      income_stability: "unknown",
      primary_goal_focus: null,
      spending_context_notes: [],
    },
    memory_chips: [],
    dismissed_memory_keys: [],
    micro_profiling_meta: {
      last_asked_at: null,
      asked_topic_keys: [],
      skipped_topic_keys: [],
    },
    last_synced_at: null,
  };
}

const LIVING_LABELS = {
  rent: "Ở trọ tự lập",
  dorm: "Ở ký túc xá",
  family: "Ở cùng gia đình",
};

const BUDGET_METHOD_SHORT = {
  method1_priority: "3 nhóm & Ưu tiên",
  method2_60_10_5_5_20: "60/10/5/5/20",
  method3_need_want_save: "Cần – Muốn & Thu–Chi–Tồn",
};

/**
 * ProfileAggregator.syncDerivedSignals() — 100% Client-side, Zero API Cost
 * Đọc dữ liệu từ 5 tính năng hiện có để cập nhật derived_signals và memory_chips.
 */
export function syncDerivedSignals(currentProfile, sources = {}) {
  const base = normalizeAiUserProfile(currentProfile);
  if (!base.auto_learn_enabled) {
    return { ...base, last_synced_at: Date.now() };
  }

  const {
    reminderSettings = null,
    loggingStreak = 0,
    weeklyReport = null,
    virtualDeductions = [],
    budgetThresholds = null,
    budgetPlan = null,
    savingsJar = null,
  } = sources;

  // 1. HabitSchedulerAI
  const peakHours = [];
  if (reminderSettings?.morning_enabled !== false && reminderSettings?.morning_time) {
    peakHours.push(reminderSettings.morning_time);
  }
  if (reminderSettings?.noon_enabled !== false && reminderSettings?.noon_time) {
    peakHours.push(reminderSettings.noon_time);
  }
  if (reminderSettings?.evening_enabled !== false && reminderSettings?.evening_time) {
    peakHours.push(reminderSettings.evening_time);
  }
  const notificationFatigue = Number(reminderSettings?.consecutive_ignored_days || 0) >= 3;

  // 2. Báo cáo tuần
  const topLeakCategory = weeklyReport?.latteFactor?.label || null;
  const highestSpendDay = weeklyReport?.maxDay?.dayLabel || null;
  const needsPct = Number(weeklyReport?.needsPct ?? 50);
  const wantsPct = Number(weeklyReport?.wantsPct ?? 50);
  const needsWantsRatio = `${needsPct}/${wantsPct}`;
  let weeklySpendTrend = "stable";
  if (weeklyReport?.expenseChangePct !== null && weeklyReport?.expenseChangePct !== undefined) {
    if (weeklyReport.expenseChangePct >= 10) weeklySpendTrend = "up";
    else if (weeklyReport.expenseChangePct <= -10) weeklySpendTrend = "down";
  }

  // 3. Khấu trừ ảo (virtual_deductions)
  let livingContext = base.derived_signals.living_context;
  const activeVds = Array.isArray(virtualDeductions) ? virtualDeductions : [];
  for (const vd of activeVds) {
    if (vd.housing_context && ["rent", "dorm", "family"].includes(vd.housing_context)) {
      livingContext = vd.housing_context;
      break;
    }
    const nm = String(vd.name || "").toLowerCase();
    if (nm.includes("trọ") || nm.includes("thuê nhà")) {
      livingContext = "rent";
      break;
    }
    if (nm.includes("ktx") || nm.includes("ký túc")) {
      livingContext = "dorm";
      break;
    }
  }

  const totalFixedCommitments = activeVds.reduce(
    (sum, vd) => sum + (Number(vd.expected_amount) || 0),
    0
  );

  const todayDay = new Date().getDate();
  const upcomingDueDays = activeVds
    .filter((vd) => vd.status !== "paid" && vd.due_day)
    .map((vd) => Number(vd.due_day))
    .sort((a, b) => {
      const da = a >= todayDay ? a - todayDay : a + 31 - todayDay;
      const db = b >= todayDay ? b - todayDay : b + 31 - todayDay;
      return da - db;
    })
    .slice(0, 3);

  const paidCount = activeVds.filter((vd) => vd.status === "paid").length;
  const onTimeBillRate =
    activeVds.length > 0 ? Math.round((paidCount / activeVds.length) * 100) : 100;

  // 4. Cảnh báo đa ngưỡng (alerted_thresholds)
  const overallPct = Number(budgetThresholds?.overall?.usagePercent || 0);
  let currentBudgetTier = "safe";
  if (overallPct >= 100) currentBudgetTier = "100";
  else if (overallPct >= 90) currentBudgetTier = "90";
  else if (overallPct >= 75) currentBudgetTier = "75";

  const exceededCats = (budgetThresholds?.categories || [])
    .filter((c) => Number(c.usagePercent) >= 75)
    .map((c) => `${c.name || c.catId} (${Math.round(c.usagePercent)}%)`)
    .slice(0, 4);

  // 5. Ngân sách & Hũ tiết kiệm
  const activeMethodId = budgetPlan?.method || "method2_60_10_5_5_20";
  const activeBudgetMethod = BUDGET_METHOD_SHORT[activeMethodId] || activeMethodId;
  const cappedCount = Object.values(budgetPlan?.category_caps || {}).filter((v) => Number(v) > 0).length;
  const priorityWishlist = Array.isArray(budgetPlan?.priority_items)
    ? budgetPlan.priority_items
        .filter((it) => !it.done && it.name)
        .slice(0, 3)
        .map((it) => String(it.name).trim())
    : [];
  const savingsJarBalance = Math.max(0, Number(savingsJar?.balance) || 0);

  const nextDerived = {
    ...base.derived_signals,
    peak_logging_hours: peakHours,
    current_streak: Math.max(0, Number(loggingStreak) || 0),
    notification_fatigue: notificationFatigue,
    top_leak_category: topLeakCategory,
    highest_spend_day: highestSpendDay,
    needs_wants_ratio: needsWantsRatio,
    weekly_spend_trend: weeklySpendTrend,
    living_context: livingContext,
    total_fixed_commitments: totalFixedCommitments,
    upcoming_due_days: upcomingDueDays,
    on_time_bill_rate: onTimeBillRate,
    current_budget_tier: currentBudgetTier,
    frequently_exceeded_categories: exceededCats,
    active_budget_method: activeBudgetMethod,
    capped_categories_count: cappedCount,
    priority_wishlist: priorityWishlist,
    savings_jar_balance: savingsJarBalance,
  };

  let nextProfile = {
    ...base,
    derived_signals: nextDerived,
    last_synced_at: Date.now(),
  };

  // Auto-sync obvious factual memory_chips (filtered through dismissed_memory_keys)
  const candidateFeatureChips = [];

  if (LIVING_LABELS[livingContext]) {
    candidateFeatureChips.push({
      key: "living_context",
      label: LIVING_LABELS[livingContext],
      source: "feature",
    });
  }
  if (activeBudgetMethod) {
    candidateFeatureChips.push({
      key: "budget_method",
      label: `Ngân sách ${activeBudgetMethod}`,
      source: "feature",
    });
  }
  if (priorityWishlist.length > 0) {
    candidateFeatureChips.push({
      key: "priority_item_1",
      label: `Ưu tiên mua: ${priorityWishlist[0].slice(0, 24)}`,
      source: "feature",
    });
  }
  if (highestSpendDay) {
    candidateFeatureChips.push({
      key: "highest_spend_day",
      label: `Hay chi mạnh vào ${highestSpendDay}`,
      source: "feature",
    });
  }
  if (topLeakCategory) {
    candidateFeatureChips.push({
      key: "top_leak",
      label: `Chi rò rỉ: ${topLeakCategory.slice(0, 22)}`,
      source: "feature",
    });
  }
  if (totalFixedCommitments > 0) {
    candidateFeatureChips.push({
      key: "fixed_commitments",
      label: `Khoản cố định ~${Math.round(totalFixedCommitments / 1000)}k/tháng`,
      source: "feature",
    });
  }

  // Keep existing chat/behavior chips intact, refresh feature chips
  const dismissed = new Set(nextProfile.dismissed_memory_keys || []);
  const nonFeatureChips = (nextProfile.memory_chips || []).filter(
    (c) => c.source !== "feature" && !dismissed.has(c.key)
  );
  const now = Date.now();
  const featureChips = candidateFeatureChips
    .filter((c) => !dismissed.has(c.key))
    .map((c) => ({
      id: `chip_${c.key}`,
      key: c.key,
      label: c.label,
      source: "feature",
      updated_at: now,
    }));

  nextProfile.memory_chips = [...nonFeatureChips, ...featureChips].slice(0, MAX_MEMORY_CHIPS);
  return nextProfile;
}

/**
 * buildPersonalizedSystemContext() — Tạo đoạn ngữ cảnh hệ thống siêu gọn (< 300 từ)
 * để nối vào systemInstruction của mọi lời gọi Gemini API.
 */
export function buildPersonalizedSystemContext(aiUserProfile) {
  const p = normalizeAiUserProfile(aiUserProfile);
  const toneGuide = {
    gentle: "Nhẹ nhàng, đồng cảm, khích lệ, không phán xét.",
    practical: "Thực tế, ngắn gọn, đi thẳng vào giải pháp khả thi.",
    strict: "Thẳng thắn, kỷ luật, nhắc nhở rõ ràng khi vượt hạn mức.",
  }[p.ai_tone];

  const lines = [
    `[AI_PROFILE_CONTEXT]`,
    `tone: ${p.ai_tone} (${toneGuide})`,
  ];

  if (p.user_custom_note) {
    lines.push(`user_note: ${p.user_custom_note}`);
  }

  if (p.auto_learn_enabled) {
    const d = p.derived_signals;
    const cf = p.chat_facts;
    lines.push(`streak_days: ${d.current_streak} | peak_hours: ${d.peak_logging_hours.join(",") || "none"} | notif_fatigue: ${d.notification_fatigue}`);
    lines.push(`weekly: leak=${d.top_leak_category || "none"}, peak_day=${d.highest_spend_day || "none"}, needs_wants=${d.needs_wants_ratio}, trend=${d.weekly_spend_trend}`);
    lines.push(`fixed_bills: living=${d.living_context}, total=${d.total_fixed_commitments}d, due_days=[${d.upcoming_due_days.join(",")}], on_time=${d.on_time_bill_rate}%`);
    lines.push(`budget_alert: tier=${d.current_budget_tier}, exceeded=[${d.frequently_exceeded_categories.join(",")}], want_overrides=${d.friction_override_count}`);
    lines.push(`plan_jar: method=${d.active_budget_method}, jar=${d.savings_jar_balance}d, save_habit=${d.income_saving_habit}, wishlist=[${d.priority_wishlist.join(",")}]`);
    lines.push(`chat_facts: income=${cf.income_stability}, goal=${cf.primary_goal_focus || "none"}, notes=[${cf.spending_context_notes.join("; ")}]`);
  }

  lines.push(
    `RULE: Tuân thủ tuyệt đối giọng điệu (${p.ai_tone}). Khi đưa lời khuyên, lồng ghép lý do cá nhân hóa tự nhiên trong 1 vế câu dựa trên dữ liệu trên (ví dụ: "Vì sắp đến ngày đóng tiền trọ và cuối tuần bạn hay chi cao hơn..."), tuyệt đối không liệt kê raw JSON hay tạo cảm giác đang giám sát người dùng.`
  );

  return lines.join("\n");
}
