// Native immersive exit restores a document whose lazy catalog groups can
// still have portrait intrinsic heights. A one-shot scroll may land below
// the player once those landscape groups materialize. Keep the control
// reachable during this short transition, never against a user's input.
export function keepNativePlayerReachable(control, canRestore) {
  let timer = 0;
  let stopped = false;
  const inputEvents = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'pagehide'];
  const deadline = performance.now() + 5000;

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    for (const event of inputEvents) window.removeEventListener(event, stop, true);
    document.removeEventListener('visibilitychange', stop);
  }
  function check() {
    if (stopped || !canRestore() || document.hidden || !control.isConnected) return stop();
    const rect = control.getBoundingClientRect();
    if (rect.width && rect.height) {
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      if (!control.contains(hit)) {
        control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      }
    }
    if (performance.now() >= deadline) return stop();
    timer = setTimeout(check, 100);
  }
  for (const event of inputEvents) window.addEventListener(event, stop, { capture: true, passive: true });
  document.addEventListener('visibilitychange', stop);
  // Give the restored flow a task before measuring; do not wait for a
  // guessed layout-settle time, since lazy groups reflow when scrolled to.
  timer = setTimeout(check, 0);
  return stop;
}
