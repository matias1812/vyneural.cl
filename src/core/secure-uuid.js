// Measurement IDs are random UUIDs, never credentials or fingerprints.
// Android's allowed minimum OS does not guarantee a WebView with randomUUID.
export function secureUuid(source = globalThis.crypto) {
  try {
    if (typeof source?.randomUUID === 'function') return source.randomUUID();
  } catch { /* try the equally secure lower-level API */ }
  try {
    if (typeof source?.getRandomValues !== 'function') return null;
    const bytes=source.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&0x0f)|0x40; // v4
    bytes[8]=(bytes[8]&0x3f)|0x80; // RFC variant
    const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  } catch { return null; } // Fail statistics closed; never use time or Math.random.
}
