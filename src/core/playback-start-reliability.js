// Very conservative start-failure reporting. Only entry points initiated
// by an explicit playback control; not startup resync, OS events, external
// API/integration calls, automatic recovery, mute, pause or inactivity.
const USER_PLAY_SOURCES = new Set(['ui', 'ui-play', 'ui-repeat', 'keyboard']);
const PRE_DISPATCH_ERRORS = new Set(['NOT_SUPPORTED', 'DENIED', 'INVALID']);
const PLAY_COMMANDS = new Set(['START_BACKGROUND_AUDIO', 'RESUME_BACKGROUND_AUDIO']);

export function canRollbackNewStart({ source, wasPlaying, previousSessionStart }) {
  // A failed resume may already have a valid paused experiment/timer/history.
  // Do not reset it. Restrict cleanup to explicit new-session attempts.
  return USER_PLAY_SOURCES.has(source) && wasPlaying === false && previousSessionStart === 0;
}

export function createPlaybackStartFailureReporter(source, emit) {
  let reported = false;
  return provider => {
    if (reported || !USER_PLAY_SOURCES.has(source) ||
        (provider !== 'audio_web' && provider !== 'audio_native')) return false;
    reported = true; // one possible event per explicit attempt, memory only
    try { return emit(provider) === true; }
    catch { return false; } // measurement must not change playback behavior
  };
}

export function nativePlayRefused(result, command) {
  if (!PLAY_COMMANDS.has(command) || !result) return false;
  // createNativeBridgeAdapter validates and returns NOT_SUPPORTED before
  // calling postMessage; DENIED/INVALID are its own pre-dispatch validation.
  // BRIDGE_ERROR is ambiguous (the service may already have started).
  if (result.ok === false) return PRE_DISPATCH_ERRORS.has(result.error);
  if (result.ok !== true) return false;
  try {
    const response = typeof result.response === 'string' ? JSON.parse(result.response) : result.response;
    // Kotlin's whitelist rejects DENIED before entering the command branch.
    // Only the matching explicit rejection is known to not dispatch. A
    // missing ack, OK/pending or generic exception is not a startup failure.
    return response?.command === command && response.status === 'DENIED';
  } catch { return false; }
}
