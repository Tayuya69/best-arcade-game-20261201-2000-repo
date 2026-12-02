// Keyboard and mouse, both steering the same skiff: arrows or A/D slide it,
// the mouse pulls it toward the pointer, Enter/Space confirms, P pauses,
// Space or Shift dashes while playing.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_DASH = 'dash';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = null;
  let mouseDown = false;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseDown = true;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  return {
    // -1, 0 or 1 from the keys; the mouse overrides it when it has moved.
    steer() {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dir += 1;
      return { dir, mouseX };
    },
    consume(action) {
      const code = action === ACTION_CONFIRM ? ['Enter', 'Space'] : action === ACTION_DASH ? ['Space', 'ShiftLeft', 'ShiftRight'] : ['KeyP', 'Escape'];
      for (const c of code) {
        if (pressed.has(c)) {
          pressed.delete(c);
          return true;
        }
      }
      if (action === ACTION_CONFIRM && mouseDown) {
        mouseDown = false;
        return true;
      }
      return false;
    },
    clearClick() {
      mouseDown = false;
    },
  };
}
