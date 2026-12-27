// Encryption: Argon2id turns the passphrase into a key, AES-256-GCM encrypts the data.
// Only the encrypted record is ever stored or shared.
import { argon2id } from 'hash-wasm';

const KDF = { m: 65536, t: 3, p: 1 };
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
// Settings stored beside the ciphertext are authenticated, so they cannot be altered unnoticed.
const header = (r) => new TextEncoder().encode(JSON.stringify([r.app, r.v, r.savedAt, r.kdf.m, r.kdf.t, r.kdf.p, r.salt]));

async function deriveKey(passphrase, salt, kdf) {
  const bytes = await argon2id({
    password: passphrase.normalize('NFKC'), salt, memorySize: kdf.m, iterations: kdf.t, parallelism: kdf.p,
    hashLength: 32, outputType: 'binary',
  });
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  bytes.fill(0);
  return key;
}

export async function newLock(passphrase) {
  const salt = random(16);
  return { salt: b64(salt), kdf: KDF, key: await deriveKey(passphrase, salt, KDF) };
}
export async function seal(data, lock) {
  const r = { app: 'client-birthdays', v: 1, savedAt: new Date().toISOString(), kdf: lock.kdf, salt: lock.salt };
  const iv = random(12);
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header(r) }, lock.key, plain);
  return { ...r, iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
export async function openWith(r, lock) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(r.iv), additionalData: header(r) }, lock.key, unb64(r.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}
export async function open(r, passphrase) {
  const lock = { salt: r.salt, kdf: r.kdf, key: await deriveKey(passphrase, unb64(r.salt), r.kdf) };
  return { lock, data: await openWith(r, lock) };
}
export function readRecord(text) {
  try {
    const r = JSON.parse(text), k = r.kdf;
    const sane = [k.m, k.t, k.p].every(Number.isInteger) && k.m >= 19456 && k.m <= 262144 && k.t >= 2 && k.t <= 10 && k.p >= 1 && k.p <= 4;
    if (r.app === 'client-birthdays' && r.v === 1 && sane && !isNaN(Date.parse(r.savedAt)) && [r.salt, r.iv, r.ct].every((x) => typeof x === 'string')) return r;
  } catch { /* not a record */ }
  return null;
}

function idb(mode, run) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('client-birthdays', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('vault');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction('vault', mode), out = run(tx.objectStore('vault'));
      tx.oncomplete = () => { db.close(); resolve(out.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
export const loadRecord = () => idb('readonly', (s) => s.get('record'));
export const storeRecord = (r) => idb('readwrite', (s) => s.put(r, 'record'));
export const eraseRecord = () => idb('readwrite', (s) => s.clear());
// Per-device settings. The key is stored only when the person chose never to lock on this device.
export const loadDevice = () => idb('readonly', (s) => s.get('device'));
export const storeDevice = (d) => idb('readwrite', (s) => s.put(d, 'device'));
