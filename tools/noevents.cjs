// For the browser tests: RANDOM EVENTS is off in the options of whatever's opened in `where` (a page, or a whole browser
// context), so that the only events in a test are the ones it asks for itself.
module.exports = (where) => where.addInitScript(() => {
  try { localStorage.setItem('ws64-settings', '{"v":2,"events":false}'); } catch (e) { /* (an empty page can't keep anything) */ }
});
