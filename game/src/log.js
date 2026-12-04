// The mission log: every discovery, sale and warning the pilot is told about,
// kept newest-first and capped so the panel never grows past the screen.
export function createLog(maxEntries = 9) {
  const entries = [];
  function add(text, kind = 'info') {
    entries.unshift({ text, kind, at: Date.now() });
    if (entries.length > maxEntries) entries.length = maxEntries;
  }
  function all() {
    return entries;
  }
  return { add, all };
}
