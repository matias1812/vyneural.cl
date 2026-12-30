// Read-only native update safety predicate: never send transport commands.
export function nativeUpdatePromptLanguage({ playing, sessionStarted, routine, jam, hidden, listening, overlay, language }) {
  if (playing || sessionStarted || routine || jam || hidden || listening || overlay) return null;
  return ['es','en','pt','fr','de','it'].includes(language) ? language : null;
}
