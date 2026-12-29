// Shows phone notifications, and opens the right page when one is tapped. That is all it does.
// It has no "fetch" listener on purpose: it never sees a page load, so it can never keep a copy of a signed-in or admin page.

self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let m = null
  try { m = e.data && e.data.json() } catch {}
  // Always show something: a phone takes permission away from a site that receives a message and shows nothing.
  if (!m || !m.title) m = { title: 'Collective Labs', body: 'There is something new for you.', url: '/account/notifications', tag: 'news' }
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, tag: m.tag, data: { url: m.url }, icon: '/icons/icon-192.png', badge: '/icons/badge-96.png' }))
})

const isAdmin = (path) => path === '/admin' || path.startsWith('/admin/')

/** Only this site's own pages, and never the admin ones. Anything else opens the dashboard. */
function pageFor(url) {
  const home = new URL('/account', self.location.origin)
  try {
    const u = typeof url === 'string' ? new URL(url, self.location.origin) : home
    return (u.origin === self.location.origin && !isAdmin(u.pathname) ? u : home).href
  } catch { return home.href }
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const to = pageFor(e.notification.data && e.notification.data.url)
  e.waitUntil((async () => {
    // Use the window that is already open, but leave an exec's admin window alone.
    const open = (await self.clients.matchAll({ type: 'window' })).find((w) => !isAdmin(new URL(w.url).pathname))
    if (open) {
      try { await open.focus(); await open.navigate(to); return } catch {}
    }
    await self.clients.openWindow(to)
  })())
})
