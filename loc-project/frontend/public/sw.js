// EduFin Service Worker — Smart Inactivity-Triggered Web Notifications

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

let scheduledTimers = [];
let sentKeys = new Set();

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function clearAllTimers() {
  for (const id of scheduledTimers) {
    clearTimeout(id);
  }
  scheduledTimers = [];
}

function isQuietHoursVN(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
  const total = h * 60 + m;
  // Giờ yên lặng: 22:30 - 07:00
  return total < 7 * 60 || total >= 22 * 60 + 30;
}

async function dispatchReminderNotification(slot, dateStr) {
  if (isQuietHoursVN()) return;
  const key = `${dateStr}:${slot}`;
  if (sentKeys.has(key)) return;

  const copy = NOTIFICATION_COPY[slot];
  if (!copy) return;

  sentKeys.add(key);

  await self.registration.showNotification(copy.title, {
    body: copy.body,
    icon: "/tuan_avatar.jpg",
    badge: "/tuan_avatar.jpg",
    tag: `edufin-reminder-${dateStr}-${slot}`,
    renotify: false,
    data: {
      url: "/?action=add",
      slot,
      dateStr,
    },
  });

  // Báo cho client (nếu đang mở) biết slot này đã được gửi
  const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of allClients) {
    client.postMessage({ type: "REMINDER_SENT", slot, dateStr });
  }
}

self.addEventListener("message", (event) => {
  const msg = event.data || {};

  if (msg.type === "CANCEL_REMINDERS") {
    clearAllTimers();
    return;
  }

  if (msg.type === "SHOW_REMINDER_NOW") {
    event.waitUntil(dispatchReminderNotification(msg.slot, msg.dateStr));
    return;
  }

  if (msg.type === "SHOW_BUDGET_ALERT") {
    const title = msg.title || "Cảnh báo ngân sách EduFin";
    const body = msg.body || "";
    const tag = msg.tag || `edufin-budget-alert-${Date.now()}`;
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: "/tuan_avatar.jpg",
        badge: "/tuan_avatar.jpg",
        tag,
        renotify: false,
        data: { url: "/" },
      })
    );
    return;
  }

  if (msg.type === "SCHEDULE_REMINDERS") {
    clearAllTimers();
    const { items = [] } = msg;
    for (const item of items) {
      if (typeof item.delayMs !== "number" || item.delayMs < 0) continue;
      const timerId = setTimeout(() => {
        dispatchReminderNotification(item.slot, item.dateStr);
      }, item.delayMs);
      scheduledTimers.push(timerId);
    }
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of allClients) {
        if ("focus" in client) {
          await client.focus();
          client.postMessage({ type: "OPEN_ADD_TX" });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow("/?action=add");
      }
    })()
  );
});
