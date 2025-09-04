// service-worker.js
// PWA service worker + reminders + settings sync

let remindersEnabled = true; // default ON (will be updated from settings.js)

/* -----------------
   INSTALL & ACTIVATE
------------------ */
self.addEventListener("install", (event) => {
  console.log("✅ Service Worker installed");
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log("✅ Service Worker activated");
  return self.clients.claim();
});

/* -----------------
   SETTINGS SYNC
------------------ */
// Listen for settings updates from the app (settings.js will postMessage)
self.addEventListener("message", (event) => {
  if (event.data?.type === "UPDATE_SETTINGS") {
    remindersEnabled = event.data.remindersEnabled;
    console.log("⚙️ SW updated remindersEnabled =", remindersEnabled);
  }
});

/* -----------------
   PUSH NOTIFICATIONS
------------------ */
self.addEventListener("push", (event) => {
  if (!remindersEnabled) {
    console.log("🔕 Push ignored (reminders disabled)");
    return;
  }

  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { title: "MyPal AI", body: event.data.text() };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "MyPal AI", {
      body: data.body || "You have a new notification!",
      icon: "assets/img/mypal-icon.png",
      badge: "assets/img/mypal-icon.png",
      data: data.data || {}, // preserve reminder/chat data
    })
  );
});

/* -----------------
   NOTIFICATION CLICK
------------------ */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.path || "index.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        const client = clientList[0];
        client.focus();
        client.postMessage({
          type: "NOTIFICATION_CLICKED",
          data: event.notification.data,
        });
        return;
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
