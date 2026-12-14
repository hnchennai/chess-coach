// RS1 (docs/specs/rani-speaks.product.md): every e2e suite but rs1.spec.js runs in "a browser with no speech" (RS-D13), so
// what it sees does not depend on the voices of the machine it runs on. Headless Chromium has the system's voices on a Mac
// and none on the Linux CI runner; with an English voice Rani's one-time "Shall I read my lines aloud?" offer would show on
// Home in every suite, on a Mac only. rs1.spec.js brings its own fake speech instead (g2.spec.js newPage, o.voice).
// Usage, in a suite's newPage: await require('./novoice.js')(ctx);
module.exports = (ctx) => ctx.addInitScript(() => {
  try { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); window.SpeechSynthesisUtterance = undefined; } catch (e) {}
});
