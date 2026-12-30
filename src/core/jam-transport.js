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

/** A pending config changes both settings and the transport anchor at one
 * server-clock deadline. Keep polling snapshots immutable. */
export function jamConfigurationAt(state, serverNow) {
  const pending = state.pending_config;
  if (!pending || serverNow < pending.effective_at_ms) return state;
  return {
    ...state,
    snapshot: pending.snapshot,
    config_revision: pending.revision,
    elapsed_at_start: pending.elapsed_at_start,
    start_at_ms: pending.start_at_ms,
    pause_at_ms: pending.pause_at_ms,
    pending_config: null,
  };
}

export function jamSessionAt(state, serverNow) {
  const active = jamConfigurationAt(state, serverNow);
  const timeline = jamTimeline(active, serverNow);
  const changeAt = active.pending_config?.effective_at_ms;
  return {
    ...timeline,
    next: changeAt != null ? Math.min(timeline.next ?? Infinity, changeAt) : timeline.next,
    snapshot: active.snapshot,
    configRevision: active.config_revision ?? 0,
  };
}
