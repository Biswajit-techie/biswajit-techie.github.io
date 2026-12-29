const EgCrypto = (() => {
  const DEFAULT_KEY = 'EGPAY-KEY-2026';

  function getKey() {
    return localStorage.getItem('egpay_enc_key') || DEFAULT_KEY;
  }

  function setKey(key) {
    localStorage.setItem('egpay_enc_key', (key || DEFAULT_KEY).trim());
  }

  function toBase64Url(bytes) {
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(str) {
    const pad = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function encryptPayload(obj, secret = getKey()) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    const key = new TextEncoder().encode(secret);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ key[i % key.length];
    return toBase64Url(out);
  }

  function decryptPayload(token, secret = getKey()) {
    const bytes = fromBase64Url(token);
    const key = new TextEncoder().encode(secret);
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length];
    return JSON.parse(new TextDecoder().decode(out));
  }

  function shortCode(len = 7) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'EG';
    for (let i = 0; i < len; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  async function hashText(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  return { encryptPayload, decryptPayload, shortCode, hashText, getKey, setKey };
})();
