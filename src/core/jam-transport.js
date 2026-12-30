/** Compute the transport at a server time, with elapsed measured in seconds. */
export function jamTimeline(state, serverNow) {
  const { snapshot, start_at_ms: start, pause_at_ms: pause, expires_at_ms: expires } = state;
  const initial = state.elapsed_at_start;
  if (serverNow >= expires) return { playing: false, elapsed: initial, next: null };
  if (start == null) return { playing: false, elapsed: initial, next: expires };
  if (serverNow < start) return { playing: false, elapsed: initial, next: Math.min(start, expires) };

  const end = Math.min(pause ?? Infinity, snapshot.duration ? start + (snapshot.duration - initial) * 1000 : Infinity, expires);
  const elapsed = initial + Math.max(0, Math.min(serverNow, end) - start) / 1000;
  return { playing: serverNow < end, elapsed, next: serverNow < end ? end : expires };
}

export function jamClockOffset(serverTime, sentAt, receivedAt) {
  return serverTime - (sentAt + receivedAt) / 2;
}
