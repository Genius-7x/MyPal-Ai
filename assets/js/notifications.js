// assets/js/notifications.js
// Unified notification utility for MyPal AI (respects settings + SW sync)

const SETTINGS_KEY = "mypal.reminders.enabled";

/* -----------------
   INIT
------------------ */
export async function initNotifications() {
  if (!("Notification" in window)) return;

  if (Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (e) {
      console.warn("Notification permission error:", e);
    }
  }

  // Register service worker (needed for background notifications)
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.register("service-worker.js");
      console.log("✅ Service Worker registered for notifications");

      // Sync current setting with SW
      const enabled = isRemindersEnabled();
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: "UPDATE_SETTINGS",
          remindersEnabled: enabled,
        });
      }

      return reg;
    } catch (err) {
      console.warn("SW registration failed:", err);
    }
  }
}

/* -----------------
   SEND NOTIFICATION
------------------ */
export async function sendNotification(title, options = {}) {
  if (!("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  // Respect settings toggle
  if (!isRemindersEnabled()) {
    console.log("🔕 Notification blocked (reminders disabled)");
    return false;
  }

  const opts = {
    icon: "assets/img/mypal-icon.png",
    badge: "assets/img/mypal-icon.png",
    timestamp: Date.now(),
    data: options.data || {}, // carry custom data (e.g., reminderId, redirect path)
    ...options,
  };

  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg?.showNotification) {
      await reg.showNotification(title, opts); // background-safe
    } else {
      new Notification(title, opts); // fallback
    }
    return true;
  } catch (err) {
    console.warn("sendNotification failed:", err);
    try {
      new Notification(title, opts);
      return true;
    } catch {
      return false;
    }
  }
}

/* -----------------
   SETTINGS HELPERS
------------------ */
export function isRemindersEnabled() {
  return localStorage.getItem(SETTINGS_KEY) === "on"; // must be ON
}

export function updateRemindersSetting(enabled) {
  localStorage.setItem(SETTINGS_KEY, enabled ? "on" : "off");

  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: "UPDATE_SETTINGS",
      remindersEnabled: enabled,
    });
  }
}
