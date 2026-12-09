// 초록이웃 알림 서비스 워커: 새 채팅 메시지 푸시를 보여 주고, 누르면 그 채팅방을 연다
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "초록이웃", body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "초록이웃", {
    body: d.body || "새 메시지가 왔어요", icon: "/icon-192.png", badge: "/icon-192.png", data: { url: d.url || "/chat" }, tag: d.url, renotify: true,
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/chat";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
