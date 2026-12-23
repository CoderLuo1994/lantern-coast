// Keyboard and pointer input. Held keys give a movement vector and the interact key is read as a
// held edge; one-shot presses (confirm, pause, map) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MAP = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MAP = new Set(['KeyM', 'Tab']);
const INTERACT = new Set(['KeyE', 'KeyF']);

export function createControls(target) {
  const held = new Set();
  let actions = 0;
  let clicked = false;

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') event.preventDefault();
    held.add(event.code);
    if (CONFIRM.has(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    else if (MAP.has(event.code) && !event.repeat) actions |= ACTION_MAP;
    else if (![...UP, ...DOWN, ...LEFT, ...RIGHT].includes(event.code)) return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => held.clear());
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
    clicked = true;
  });

  return {
    /** Movement as {x, y}, each -1, 0 or 1 (the diagonal is not faster: callers normalise). */
    move() {
      const any = (set) => [...set].some((code) => held.has(code));
      const x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0);
      const y = (any(DOWN) ? 1 : 0) - (any(UP) ? 1 : 0);
      return { x, y };
    },
    /** True while an interact key is held. */
    interactHeld() {
      return [...INTERACT].some((code) => held.has(code));
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Whether a pointer press happened since the last call. */
    takeClick() {
      const taken = clicked;
      clicked = false;
      return taken;
    },
  };
}
