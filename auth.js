const EgAuth = (() => {
  const SESSION_KEY = 'egpay_session_user';
  const LOCAL_USERS_KEY = 'egpay_local_users';

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  }

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    location.href = './index.html';
  }

  function requireAuth() {
    const user = getSession();
    if (!user) {
      location.href = './index.html';
      return null;
    }
    return user;
  }

  function getLocalUsers() {
    try { return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]'); }
    catch { return []; }
  }

  function saveLocalUser(user) {
    const users = getLocalUsers();
    const idx = users.findIndex((u) => u.phone === user.phone);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }

  return { getSession, setSession, logout, requireAuth, getLocalUsers, saveLocalUser };
})();
