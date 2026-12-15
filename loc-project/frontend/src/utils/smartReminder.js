import { remindersApi } from "../api";

const SENT_STORAGE_KEY = "edufin_sent_reminders_v1";
const RECOVERY_TRACK_KEY = "edufin_recovery_track_v1";
const FIRST_USED_KEY = "edufin_first_used_date_v1";

const NOTIFICATION_COPY = {
  morning: {
    title: "Ghi chép thu chi",
    body: "Hôm qua bạn chưa ghi chép, cập nhật khoản ăn sáng hôm nay nhé.",
  },
  noon: {
    title: "Nhắc ghi chép bữa trưa",
    body: "Đừng bỏ trống sổ hôm nay, ghi nhanh khoản chi bữa trưa nào.",
  },
  evening: {
    title: "Chốt sổ thu chi hôm nay",
    body: "Ghi lại chi tiêu hôm nay để nối lại chuỗi theo dõi nhé.",
  },
};

let clientTimers = [];
let midnightCheckTimer = null;
let swRegistration = null;

export function getVNDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

function getVNNowMinutes() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
  const s = Number(parts.find((p) => p.type === "second")?.value || 0);
  return { totalMinutes: h * 60 + m, seconds: s };
}

function parseHHMM(hhmm) {
  if (!/^\d{2}:\d{2}$/.test(String(hhmm || ""))) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function isQuietHours(totalMinutes) {
  return totalMinutes < 7 * 60 || totalMinutes >= 22 * 60 + 30;
}

function getSentSet() {
  try {
    const raw = localStorage.getItem(SENT_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    const today = getVNDateStr(0);
    return new Set(arr.filter((k) => String(k).startsWith(`${today}:`)));
  } catch {
    return new Set();
  }
}

export function markSlotSent(dateStr, slot) {
  try {
    const set = getSentSet();
    set.add(`${dateStr}:${slot}`);
    localStorage.setItem(SENT_STORAGE_KEY, JSON.stringify([...set]));
  } catch {}
}

export async function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return swRegistration;
  } catch (err) {
    console.warn("Service Worker registration failed:", err.message);
    return null;
  }
}

export async function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function clearClientReminderTimers() {
  for (const id of clientTimers) {
    clearTimeout(id);
  }
  clientTimers = [];
  if (midnightCheckTimer) {
    clearTimeout(midnightCheckTimer);
    midnightCheckTimer = null;
  }
}

export async function cancelAllReminders() {
  clearClientReminderTimers();
  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration("/"));
    if (reg?.active) {
      reg.active.postMessage({ type: "CANCEL_REMINDERS" });
    }
  } catch {}
}

async function triggerNotification(slot, dateStr) {
  const { totalMinutes } = getVNNowMinutes();
  if (isQuietHours(totalMinutes)) return;

  const sentSet = getSentSet();
  if (sentSet.has(`${dateStr}:${slot}`)) return;

  const copy = NOTIFICATION_COPY[slot];
  if (!copy) return;

  markSlotSent(dateStr, slot);

  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration("/"));
    if (reg?.active) {
      reg.active.postMessage({ type: "SHOW_REMINDER_NOW", slot, dateStr });
      return;
    }
    if (reg && typeof reg.showNotification === "function") {
      await reg.showNotification(copy.title, {
        body: copy.body,
        icon: "/tuan_avatar.jpg",
        badge: "/tuan_avatar.jpg",
        tag: `edufin-reminder-${dateStr}-${slot}`,
        data: { url: "/?action=add", slot, dateStr },
      });
    }
  } catch (err) {
    console.warn("Không thể hiển thị Web Notification:", err.message);
  }
}

function getRecoveryTrack() {
  try {
    const raw = localStorage.getItem(RECOVERY_TRACK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setRecoveryTrack(data) {
  try {
    localStorage.setItem(RECOVERY_TRACK_KEY, JSON.stringify(data));
  } catch {}
}

function getOrInitFirstUsedDate(reminderState, todayVN) {
  const fromDb = reminderState?.tapering?.first_used_date || reminderState?.settings?.first_used_date;
  if (fromDb) return String(fromDb).slice(0, 10);
  try {
    const stored = localStorage.getItem(FIRST_USED_KEY);
    if (stored) return stored;
    localStorage.setItem(FIRST_USED_KEY, todayVN);
    return todayVN;
  } catch {
    return todayVN;
  }
}

function diffDaysYMD(fromStr, toStr) {
  const [y1, m1, d1] = String(fromStr || "").slice(0, 10).split("-").map(Number);
  const [y2, m2, d2] = String(toStr || "").slice(0, 10).split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 1;
  return Math.max(1, Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000) + 1);
}

function computeClientStreak(transactions = [], todayVN) {
  const dateSet = new Set(
    transactions.map((t) => String(t.logged_date || t.transaction_date || t.date || "").slice(0, 10))
  );
  let streak = 0;
  let offset = dateSet.has(todayVN) ? 0 : -1;
  while (streak < 35) {
    const d = getVNDateStr(offset);
    if (dateSet.has(d)) {
      streak += 1;
      offset -= 1;
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Đánh giá trạng thái nhắc nhở thông minh theo 3 giai đoạn Adaptive Tapering:
 * - Giai đoạn 1 (Ngày 1-3): Chủ động nhắc 2-3 mốc/ngày; tự hủy nếu hôm nay >= 2 giao dịch hoặc đã ghi sau 18:00.
 * - Giai đoạn 2 (Ngày 4-7): Tối đa 1 lần/ngày vào buổi tối; chỉ nhắc nếu hôm nay chưa ghi giao dịch nào.
 * - Giai đoạn 3 (Ngày 8+ hoặc streak >= 7): Ngủ đông thông minh (chỉ nhắc khi hôm qua == 0 và hôm nay == 0).
 */
export async function evaluateAndScheduleReminders({ token, transactions = [], reminderState }) {
  if (!token || !reminderState?.settings) {
    await cancelAllReminders();
    return { mode: "idle" };
  }

  const { settings } = reminderState;
  const todayVN = getVNDateStr(0);
  const yesterdayVN = getVNDateStr(-1);

  const yesterdayTxCount = transactions.filter((t) => String(t.date || "").slice(0, 10) === yesterdayVN).length;
  const todayTxs = transactions.filter((t) => String(t.date || "").slice(0, 10) === todayVN);
  const todayTxCount = todayTxs.length;

  const firstUsed = getOrInitFirstUsedDate(reminderState, todayVN);
  const daysSinceStart = reminderState?.tapering?.days_since_start || diffDaysYMD(firstUsed, todayVN);
  const currentStreak = reminderState?.tapering?.current_streak ?? computeClientStreak(transactions, todayVN);
  const hasTxAfter18Today = Boolean(reminderState?.tapering?.has_tx_after_18_today) ||
    todayTxs.some((t) => {
      if (!t.created_at) return false;
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        hour12: false,
      }).formatToParts(new Date(t.created_at));
      const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
      return h >= 18;
    });

  let taperingStage = 3;
  if (daysSinceStart <= 3 && currentStreak < 7) taperingStage = 1;
  else if (daysSinceStart <= 7 && currentStreak < 7) taperingStage = 2;

  // Kiểm tra xem ngày Recovery trước đó có bị bỏ qua trọn ngày không (chỉ áp dụng Stage 3)
  const prevTrack = getRecoveryTrack();
  if (prevTrack && prevTrack.date && prevTrack.date < todayVN && prevTrack.hadZeroYesterday && !prevTrack.interacted) {
    const hadTxOnPrevDay = transactions.some((t) => String(t.date || "").slice(0, 10) === prevTrack.date);
    if (!hadTxOnPrevDay && taperingStage === 3) {
      remindersApi.reportInteraction(token, "ignored_day").catch(() => {});
    }
    setRecoveryTrack(null);
  }

  // Điều kiện dừng / Ngủ đông theo từng giai đoạn
  const shouldStopToday =
    (taperingStage === 1 && (todayTxCount >= 2 || hasTxAfter18Today)) ||
    (taperingStage === 2 && todayTxCount >= 1) ||
    (taperingStage === 3 && (yesterdayTxCount > 0 || todayTxCount > 0));

  if (shouldStopToday) {
    await cancelAllReminders();
    if (todayTxCount > 0) {
      setRecoveryTrack({ date: todayVN, hadZeroYesterday: yesterdayTxCount === 0, interacted: true });
    }
    return { mode: "idle", taperingStage, daysSinceStart, yesterdayTxCount, todayTxCount };
  }

  // Chưa bật thông báo hoặc chưa cấp quyền trình duyệt
  if (!settings.enabled || typeof Notification === "undefined" || Notification.permission !== "granted") {
    await cancelAllReminders();
    return { mode: "disabled", taperingStage, daysSinceStart, yesterdayTxCount, todayTxCount };
  }

  if (taperingStage === 3) {
    setRecoveryTrack({ date: todayVN, hadZeroYesterday: true, interacted: false });
  }

  const { totalMinutes, seconds } = getVNNowMinutes();
  const consecutiveIgnored = Number(settings.consecutive_ignored_days) || 0;
  const eveningOnlyMode = taperingStage === 2 || (taperingStage === 3 && consecutiveIgnored >= 3);

  const candidateSlots = eveningOnlyMode
    ? [{ slot: "evening", enabled: true, time: settings.evening_time || "19:45" }]
    : [
        { slot: "morning", enabled: settings.morning_enabled !== false, time: settings.morning_time || "08:45" },
        { slot: "noon", enabled: settings.noon_enabled !== false, time: settings.noon_time || "12:45" },
        { slot: "evening", enabled: settings.evening_enabled !== false, time: settings.evening_time || "19:45" },
      ];

  const sentSet = getSentSet();
  const upcomingItems = [];

  clearClientReminderTimers();

  for (const item of candidateSlots) {
    if (!item.enabled) continue;
    if (sentSet.has(`${todayVN}:${item.slot}`)) continue;

    const targetMins = parseHHMM(item.time);
    if (targetMins === null || isQuietHours(targetMins)) continue;

    const diffMins = targetMins - totalMinutes;
    if (diffMins >= 0) {
      const delayMs = Math.max(1000, (diffMins * 60 - seconds) * 1000);
      upcomingItems.push({ slot: item.slot, dateStr: todayVN, delayMs });

      const timerId = setTimeout(() => {
        triggerNotification(item.slot, todayVN);
      }, delayMs);
      clientTimers.push(timerId);
    }
  }

  // Đồng bộ lịch sang Service Worker
  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration("/"));
    if (reg?.active) {
      reg.active.postMessage({
        type: "SCHEDULE_REMINDERS",
        items: upcomingItems,
      });
    }
  } catch {}

  // Hẹn kiểm tra lại vào 07:00 sáng ngày hôm sau nếu app vẫn đang mở
  const minsUntil7AM =
    totalMinutes < 7 * 60 ? 7 * 60 - totalMinutes : 24 * 60 - totalMinutes + 7 * 60;
  midnightCheckTimer = setTimeout(() => {
    evaluateAndScheduleReminders({ token, transactions, reminderState });
  }, (minsUntil7AM * 60 + 5) * 1000);

  return {
    mode: "recovery",
    eveningOnlyMode,
    scheduledCount: upcomingItems.length,
    upcomingSlots: upcomingItems.map((i) => i.slot),
  };
}
