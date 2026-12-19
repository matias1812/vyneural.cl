// The clock advances with rendered audio, independently of UI timers.
export function createMeter(clock, emit, uuid) {
  let session, previous, active = false, elapsed = 0, reported = 0;
  function sample(kind) {
    if (!session) return;
    const now = clock();
    if (active && Number.isFinite(now) && Number.isFinite(previous)) {
      elapsed += Math.max(0, now - previous);
    }
    previous = now;
    const seconds = Math.floor(elapsed) - reported;
    if (seconds || kind !== 'heartbeat') emit(kind, session, seconds);
    reported += seconds;
  }
  return {
    start(fresh) {
      if (fresh && session) this.end(false);
      const resume = !!session;
      if (!resume) {
        session = uuid();
        elapsed = reported = 0;
      }
      previous = clock();
      active = true;
      emit(resume ? 'resumed' : 'started', session, 0);
    },
    tick() { if (active) sample('heartbeat'); },
    pause() { if (active) sample('paused'); active = false; },
    end(complete) {
      sample(complete ? 'completed' : 'stopped');
      active = false;
      session = null;
    },
    seconds() { return Math.floor(elapsed); },
  };
}
