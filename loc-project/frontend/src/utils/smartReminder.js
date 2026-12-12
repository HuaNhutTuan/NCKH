import { remindersApi } from "../api";

const SENT_STORAGE_KEY = "edufin_sent_reminders_v1";
const RECOVERY_TRACK_KEY = "edufin_recovery_track_v1";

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

/**
 * Đánh giá trạng thái nhắc nhở thông minh:
 * - Nếu hôm qua đã ghi >= 1 giao dịch HOẶC hôm nay đã ghi >= 1 giao dịch -> Ngủ đông (hủy mọi mốc).
 * - Nếu hôm qua == 0 giao dịch và hôm nay == 0 giao dịch -> Kích hoạt Recovery Mode.
 * - Nếu bỏ qua 3 ngày liên tiếp -> chỉ giữ mốc tối.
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
  const todayTxCount = transactions.filter((t) => String(t.date || "").slice(0, 10) === todayVN).length;

  // Kiểm tra xem ngày Recovery trước đó có bị bỏ qua trọn ngày không
  const prevTrack = getRecoveryTrack();
  if (prevTrack && prevTrack.date && prevTrack.date < todayVN && prevTrack.hadZeroYesterday && !prevTrack.interacted) {
    const hadTxOnPrevDay = transactions.some((t) => String(t.date || "").slice(0, 10) === prevTrack.date);
    if (!hadTxOnPrevDay) {
      remindersApi.reportInteraction(token, "ignored_day").catch(() => {});
    }
    setRecoveryTrack(null);
  }

  // Trạng thái Ngủ đông (Idle) hoặc Auto-Stop khi đã có giao dịch hôm nay
  if (yesterdayTxCount > 0 || todayTxCount > 0) {
    await cancelAllReminders();
    if (todayTxCount > 0) {
      setRecoveryTrack({ date: todayVN, hadZeroYesterday: yesterdayTxCount === 0, interacted: true });
    }
    return { mode: "idle", yesterdayTxCount, todayTxCount };
  }

  // Chưa bật thông báo hoặc chưa cấp quyền trình duyệt
  if (!settings.enabled || typeof Notification === "undefined" || Notification.permission !== "granted") {
    await cancelAllReminders();
    return { mode: "disabled", yesterdayTxCount, todayTxCount };
  }

  // Recovery Mode được kích hoạt!
  setRecoveryTrack({ date: todayVN, hadZeroYesterday: true, interacted: false });

  const { totalMinutes, seconds } = getVNNowMinutes();
  const consecutiveIgnored = Number(settings.consecutive_ignored_days) || 0;
  const eveningOnlyMode = consecutiveIgnored >= 3;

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
