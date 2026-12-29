// The clock advances with rendered audio, independently of UI timers.
export function createMeter(clock, emit, uuid) {
  let session, previous, hasSession = false, active = false, elapsed = 0, reported = 0;
  function sample(kind) {
    if (!hasSession) return;
    const now = clock();
    if (active && Number.isFinite(now) && Number.isFinite(previous)) {
      elapsed += Math.max(0, now - previous);
    }
    previous = now;
    const seconds = Math.floor(elapsed) - reported;
    if (session && (seconds || kind !== 'heartbeat')) emit(kind, session, seconds);
    reported += seconds;
  }
  return {
    start(fresh) {
      if (fresh && hasSession) this.end(false);
      const resume = hasSession;
      if (!resume) {
        session = uuid();
        hasSession = true;
        elapsed = reported = 0;
      }
      previous = clock();
      active = true;
      if (session) emit(resume ? 'resumed' : 'started', session, 0);
    },
    tick() { if (active) sample('heartbeat'); },
    pause() { if (active) sample('paused'); active = false; },
    end(complete) {
      sample(complete ? 'completed' : 'stopped');
      active = false;
      session = null;
      hasSession = false;
    },
    seconds() { return Math.floor(elapsed); },
  };
}
