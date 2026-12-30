/** Copy only the explicitly selected Jam identifier; never read clipboard. */
export async function copyJamHandle(handle) {
  if (typeof handle !== 'string' || !handle) return false;
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(handle); return true; } } catch {}
  const field = document.createElement('textarea');
  field.value = handle; field.readOnly = true;
  field.style.position = 'fixed'; field.style.opacity = '0'; field.style.pointerEvents = 'none';
  const active = document.activeElement;
  (active?.closest('dialog[open]') || document.body).append(field);
  try { field.focus(); field.select(); return document.execCommand('copy'); }
  catch { return false; }
  finally { field.remove(); active?.focus(); }
}
