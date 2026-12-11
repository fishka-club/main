// Флаг «в этом браузере выполнен вход в админку». Нужен, чтобы публичный сайт не грузил firebase/auth у обычных посетителей:
// вкладка «Админка» проверяется только если флаг стоит. Флаг ставит и снимает страница входа (admin/AdminApp.tsx).
const KEY = 'fishka-admin'

export const readAdminFlag = (): boolean => {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

export const setAdminFlag = (on: boolean) => {
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { /* без localStorage вкладка просто не появится */ }
  window.dispatchEvent(new Event(KEY))
}

export const ADMIN_FLAG_EVENT = KEY
