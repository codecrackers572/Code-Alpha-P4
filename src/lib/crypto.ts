// End-to-end encryption helpers using AES-GCM via the Web Crypto API.
// Each room derives a symmetric key from its room code + a salt using PBKDF2,
// so messages are unreadable on the server without the room code.

const enc = new TextEncoder()
const dec = new TextDecoder()

async function deriveKey(roomCode: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(roomCode),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function bufToB64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

function b64ToBuf(b64: string): ArrayBuffer {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer
}

export async function encryptMessage(plain: string, roomCode: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(roomCode, salt)
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    enc.encode(plain),
  )
  return `${bufToB64(salt.buffer)}:${bufToB64(iv.buffer)}:${bufToB64(ct)}`
}

export async function decryptMessage(payload: string, roomCode: string): Promise<string> {
  try {
    const [saltB64, ivB64, ctB64] = payload.split(':')
    if (!saltB64 || !ivB64 || !ctB64) return '[unreadable]'
    const salt = new Uint8Array(b64ToBuf(saltB64))
    const iv = new Uint8Array(b64ToBuf(ivB64))
    const key = await deriveKey(roomCode, salt)
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      b64ToBuf(ctB64),
    )
    return dec.decode(pt)
  } catch {
    return '[unreadable]'
  }
}
