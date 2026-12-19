// RupeeTrade Service Worker — reliable OS notifications & Web Push ready

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle real Web Push payloads (when deployed on HTTPS with VAPID keys)
self.addEventListener("push", (event) => {
  let payload = {
    title: "STOP TRADING — High-Impact News",
    body: "A Forex Factory High/Medium impact event is starting in 10 minutes.",
    url: "/news",
    tag: "news-alert",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch {
    if (event.data) payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon.svg",
      badge: "/icon.svg",
      tag: payload.tag,
      requireInteraction: true,
      data: { url: payload.url || "/news" },
    })
  );
});

// Open or focus /news when the user clicks a news alert notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/news";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
