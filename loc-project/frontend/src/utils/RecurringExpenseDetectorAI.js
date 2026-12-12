import { virtualDeductionsApi } from "../api";
import { addDaysYMD, getTodayVN, normalizeTxDate } from "./weeklyReport";

const CACHE_KEY_PREFIX = "edufin_recurring_ai_cache_";
const DISMISSED_KEY_PREFIX = "edufin_recurring_ai_dismissed_";

export function getLocalRecurringCache(userId) {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${userId || "anon"}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalRecurringCache(userId, cache) {
  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${userId || "anon"}`, JSON.stringify(cache));
  } catch {}
}

export function getLocalDismissedAI(userId) {
  try {
    const raw = localStorage.getItem(`${DISMISSED_KEY_PREFIX}${userId || "anon"}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addLocalDismissedAI(userId, { id, name }) {
  try {
    const cur = getLocalDismissedAI(userId);
    if (id) cur.push(String(id));
    if (name) cur.push(String(name).trim().toLowerCase());
    const uniq = Array.from(new Set(cur));
    localStorage.setItem(`${DISMISSED_KEY_PREFIX}${userId || "anon"}`, JSON.stringify(uniq));
    return uniq;
  } catch {
    return [];
  }
}

/**
 * Tiền xử lý giao dịch chi tiêu 60 ngày gần nhất ở client trước khi gửi Gemini API
 */
export function preprocessExpensesForAI(
  transactions = [],
  existingDeductions = [],
  dismissedIds = []
) {
  const todayVN = getTodayVN();
  const cutoff60 = addDaysYMD(todayVN, -60);

  const existingNameSet = new Set(
    existingDeductions.map((d) => String(d.name || "").trim().toLowerCase())
  );
  const dismissedSet = new Set(
    dismissedIds.map((d) => String(d).trim().toLowerCase())
  );

  const recentExpenses = transactions.filter((t) => {
    if (t.type !== "expense") return false;
    if (t.is_virtual_deduction) return false;
    const d = normalizeTxDate(t.transaction_date || t.date);
    if (!d || d < cutoff60) return false;

    const noteLow = String(t.note || "").trim().toLowerCase();
    if (noteLow && existingNameSet.has(noteLow)) return false;
    if (noteLow && dismissedSet.has(noteLow)) return false;
    return true;
  });

  return recentExpenses.map((t) => ({
    date: normalizeTxDate(t.transaction_date || t.date),
    amount: Number(t.amount) || 0,
    category: t.cat || t.category || "other",
    note: String(t.note || "").trim(),
    nature: t.nature === "want" ? "Mong muốn" : "Thiết yếu",
  }));
}

/**
 * Kiểm tra điều kiện cache: chỉ quét ngầm tự động khi có >= 3 giao dịch chi tiêu mới
 * hoặc đã qua 24 giờ kể từ lần quét gần nhất
 */
export function shouldAutoScanRecurringAI(transactions = [], cache = null) {
  const expenseCount = transactions.filter((t) => t.type === "expense" && !t.is_virtual_deduction).length;
  if (expenseCount === 0) return false;
  if (!cache || !cache.last_scanned_at) return true;

  const newTxDelta = expenseCount - (Number(cache.last_tx_count) || 0);
  if (newTxDelta >= 3) return true;

  const lastMs = new Date(cache.last_scanned_at).getTime();
  if (isNaN(lastMs)) return true;
  const hoursElapsed = (Date.now() - lastMs) / (1000 * 60 * 60);
  return hoursElapsed >= 24;
}

/**
 * Hàm chính quét và phát hiện khoản chi cố định qua Gemini API (module RecurringExpenseDetectorAI)
 */
export async function detectRecurringExpensesAI({
  token,
  userId,
  transactions = [],
  existingDeductions = [],
  dbAiState = null,
  force = false,
}) {
  const localCache = getLocalRecurringCache(userId);
  const effectiveCache =
    dbAiState && dbAiState.last_scanned_at
      ? dbAiState
      : localCache;

  const dismissedIds = Array.from(
    new Set([
      ...getLocalDismissedAI(userId),
      ...(dbAiState?.dismissed || []),
    ])
  );

  if (!force && !shouldAutoScanRecurringAI(transactions, effectiveCache)) {
    const existingLower = new Set(existingDeductions.map((d) => String(d.name || "").trim().toLowerCase()));
    const dismissedLower = new Set(dismissedIds.map((d) => String(d).trim().toLowerCase()));
    const cachedList = (effectiveCache?.suggestions || []).filter((s) => {
      const n = String(s.name || "").trim().toLowerCase();
      const id = String(s.id || "").trim().toLowerCase();
      return n && !existingLower.has(n) && !dismissedLower.has(n) && !dismissedLower.has(id);
    });
    return { suggestions: cachedList, fromCache: true };
  }

  const candidates = preprocessExpensesForAI(transactions, existingDeductions, dismissedIds);
  if (candidates.length === 0) {
    return { suggestions: [], fromCache: false };
  }

  const expenseCount = transactions.filter((t) => t.type === "expense" && !t.is_virtual_deduction).length;
  const existingNames = existingDeductions.map((d) => d.name);

  const res = await virtualDeductionsApi.detectAI(token, {
    candidates,
    existingNames,
    dismissedIds,
    txCount: expenseCount,
  });

  const nextCache = {
    suggestions: res.suggestions || [],
    last_tx_count: res.last_tx_count ?? expenseCount,
    last_scanned_at: res.last_scanned_at || new Date().toISOString(),
  };
  setLocalRecurringCache(userId, nextCache);

  return { suggestions: nextCache.suggestions, fromCache: false, source: res.source };
}
