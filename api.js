const EgApi = (() => {
  const DEPLOYMENT_ID = 'AKfycbzTNpbp4Uaiga-mtSgQC44UZPAD3RhYSULlLe5-SpH6MLxG0j6J3Zu7Pdjn-hBJLMzjMA';
  const DEFAULT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbzTNpbp4Uaiga-mtSgQC44UZPAD3RhYSULlLe5-SpH6MLxG0j6J3Zu7Pdjn-hBJLMzjMA/exec';
  const SHEET_URL_KEY = 'egpay_sheets_url';
  const LOCAL_LINKS_KEY = 'egpay_links_cache';

  function getSheetUrl() {
    const saved = (localStorage.getItem(SHEET_URL_KEY) || '').trim();
    return saved || DEFAULT_SHEET_URL;
  }

  function setSheetUrl(url) {
    const clean = (url || '').trim();
    if (!clean) localStorage.setItem(SHEET_URL_KEY, DEFAULT_SHEET_URL);
    else localStorage.setItem(SHEET_URL_KEY, clean);
  }

  function readCache() {
    try { return JSON.parse(localStorage.getItem(LOCAL_LINKS_KEY) || '[]'); }
    catch { return []; }
  }

  function writeCache(links) {
    localStorage.setItem(LOCAL_LINKS_KEY, JSON.stringify(links));
  }

  function upsertCache(link) {
    const list = readCache();
    const i = list.findIndex((x) => x.code === link.code);
    if (i >= 0) list[i] = { ...list[i], ...link };
    else list.unshift(link);
    writeCache(list);
  }

  async function postSheet(payload) {
    const url = getSheetUrl();
    if (!url) return { ok: false, offline: true };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { ok: false, offline: true, error: String(err) };
    }
  }

  async function ping() {
    const url = getSheetUrl();
    const res = await fetch(`${url}?action=ping`);
    return res.json();
  }

  async function register(userInput) {
    const passwordHash = await EgCrypto.hashText(userInput.password);
    const user = {
      userId: 'USR_' + Date.now(),
      name: userInput.name.trim(),
      business: userInput.business.trim(),
      phone: userInput.phone.trim(),
      upi: userInput.upi.trim(),
      passwordHash
    };

    const remote = await postSheet({ action: 'register', ...user });
    if (remote.ok) {
      EgAuth.saveLocalUser(user);
      return { ok: true, user };
    }
    if (remote.offline) {
      const exists = EgAuth.getLocalUsers().some((u) => u.phone === user.phone);
      if (exists) return { ok: false, error: 'Phone already registered locally.' };
      EgAuth.saveLocalUser(user);
      return { ok: true, user };
    }
    return remote;
  }

  async function login(phone, password) {
    const passwordHash = await EgCrypto.hashText(password);
    const remote = await postSheet({ action: 'login', phone: phone.trim(), passwordHash });
    if (remote.ok && remote.user) return { ok: true, user: remote.user };

    const local = EgAuth.getLocalUsers().find(
      (u) => u.phone === phone.trim() && u.passwordHash === passwordHash
    );
    if (local) return { ok: true, user: local };
    return { ok: false, error: remote.error || 'Invalid credentials.' };
  }

  async function createLink(linkData) {
    const code = EgCrypto.shortCode();
    const enc = EgCrypto.encryptPayload({
      code,
      business: linkData.business,
      upi: linkData.upi,
      amount: Number(linkData.amount),
      description: linkData.description || '',
      reference: linkData.reference || code,
      customerName: linkData.customerName || '',
      customerPhone: linkData.customerPhone || ''
    });

    const record = {
      ...linkData,
      code,
      amount: Number(linkData.amount),
      encPayload: enc,
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    upsertCache(record);
    await postSheet({ action: 'createLink', ...record });
    return record;
  }

  async function fetchLinks(userId) {
    const url = getSheetUrl();
    if (url) {
      try {
        const res = await fetch(`${url}?action=getLinks&userId=${encodeURIComponent(userId)}`);
        const data = await res.json();
        if (data.ok && Array.isArray(data.links)) {
          writeCache(data.links);
          return data.links;
        }
      } catch (_) {}
    }
    return readCache().filter((l) => !userId || l.userId === userId);
  }

  async function getLinkByCode(code) {
    const url = getSheetUrl();
    if (url) {
      try {
        const res = await fetch(`${url}?action=getLink&code=${encodeURIComponent(code)}`);
        const data = await res.json();
        if (data.ok && data.link) {
          upsertCache(data.link);
          return data.link;
        }
      } catch (_) {}
    }
    return readCache().find((l) => l.code === code) || null;
  }

  async function updateStatus(code, status) {
    const list = readCache();
    const target = list.find((l) => l.code === code);
    if (target) {
      target.status = status;
      target.updatedAt = new Date().toISOString();
      writeCache(list);
    }
    await postSheet({ action: 'updateStatus', code, status });
  }

  return {
    DEPLOYMENT_ID, DEFAULT_SHEET_URL,
    getSheetUrl, setSheetUrl, ping, register, login,
    createLink, fetchLinks, getLinkByCode, updateStatus
  };
})();
