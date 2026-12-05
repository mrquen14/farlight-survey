// Keyboard and mouse: which keys are held, which went down this frame, where the cursor is, and the
// clicks and wheel turns waiting to be handled.

const FLIGHT_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, left: false, inside: false },
    clicks: [],
    wheel: 0,
  };
  window.addEventListener('keydown', (e) => {
    if (FLIGHT_KEYS.has(e.code)) e.preventDefault();
    if (!input.held.has(e.code)) input.pressed.add(e.code);
    input.held.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.held.delete(e.code));
  window.addEventListener('blur', () => {
    input.held.clear();
    input.mouse.left = false;
  });
  const place = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  };
  canvas.addEventListener('mousemove', (e) => {
    place(e);
    input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
    input.mouse.left = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    place(e);
    if (e.button === 0) input.mouse.left = true;
    input.clicks.push({ x: input.mouse.x, y: input.mouse.y, button: e.button });
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouse.left = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheel += Math.sign(e.deltaY);
  }, { passive: false });
  return input;
}

export function isHeld(input, ...codes) {
  return codes.some((c) => input.held.has(c));
}

export function wasPressed(input, ...codes) {
  return codes.some((c) => input.pressed.has(c));
}

/** Clears this frame's edges once they have been handled. */
export function endFrame(input) {
  input.pressed.clear();
  input.clicks.length = 0;
  input.wheel = 0;
}
