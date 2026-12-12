// Keyboard control. Mouse clicks route through data-action attributes in
// main.js; this file translates keys into the same action vocabulary:
// 1–5 pick a card (then 1–3 pick its target), E/Space end the turn,
// H toggles help, Esc closes overlays or cancels targeting.

export function attachKeyboard(getRun, actions) {
  window.addEventListener("keydown", (event) => {
    const run = getRun();
    const key = event.key.toLowerCase();
    if (key === "escape") {
      actions.escape();
      return;
    }
    if (key === "h") {
      actions.toggleHelp();
      return;
    }
    if (run.screen === "title" && (key === "enter" || key === " ")) {
      event.preventDefault();
      actions.start();
      return;
    }
    if (run.screen !== "combat" || !run.combat || run.combat.over) return;
    if (key === "e" || key === " ") {
      event.preventDefault();
      actions.endTurn();
      return;
    }
    const digit = Number.parseInt(key, 10);
    if (digit >= 1 && digit <= 5) {
      if (run.combat.selectedUid != null) actions.targetByIndex(digit - 1);
      else actions.playCardByIndex(digit - 1);
    }
  });
}
