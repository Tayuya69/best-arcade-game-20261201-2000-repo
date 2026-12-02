// Keyboard and mouse, fused into one small state object the world reads
// each step. Arrow keys and A/D steer, Space or Shift dashes, the mouse
// steers by position, and Enter / R / click start and restart the game.
// Nothing here knows about drawing — it only reports what the player did.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    left: false,
    right: false,
    dashPressed: false,
    dashHeld: false,
    startPressed: false,
    restartPressed: false,
    mouseX: null,
    usingMouse: false,
  };

  function steer() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    steer();
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.dashPressed = true;
      input.dashHeld = true;
    }
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    steer();
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.dashHeld = false;
    }
  });

  window.addEventListener('blur', () => {
    keys.clear();
    steer();
    input.dashHeld = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    input.mouseX = (event.clientX - rect.left) * scale;
    input.usingMouse = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    input.mouseX = (event.clientX - rect.left) * scale;
    input.usingMouse = true;
    input.startPressed = true;
  });

  // The world eats these one-shot flags once per step so a single press
  // never fires twice.
  input.eat = function eat() {
    const pressed = {
      dash: input.dashPressed,
      start: input.startPressed,
      restart: input.restartPressed,
    };
    input.dashPressed = false;
    input.startPressed = false;
    input.restartPressed = false;
    return pressed;
  };

  return input;
}
