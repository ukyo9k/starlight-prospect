// Keyboard and mouse: arrows/WASD to fly, E to act, Q to scan, A for autopilot,
// P pause, M mute, R restart. Clicking a body selects it — and starts the job the
// ship is close enough for. Clicking empty space clears the selection.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_ACT = 'act';
export const ACTION_SCAN = 'scan';
export const ACTION_AUTOPILOT = 'autopilot';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

export function createInput(canvas, onClick, onAction) {
  const keys = new Set();
  const pressed = new Set();

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function down(event) {
    const key = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) {
      pressed.add(key);
      if (key === 'Enter' || key === ' ') onAction(ACTION_CONFIRM);
      if (key === 'e') onAction(ACTION_ACT);
      if (key === 'q') onAction(ACTION_SCAN);
      if (key === 'a') onAction(ACTION_AUTOPILOT);
      if (key === 'p') onAction(ACTION_PAUSE);
      if (key === 'm') onAction(ACTION_MUTE);
      if (key === 'r') onAction(ACTION_RESTART);
    }
    keys.add(key);
  }

  function up(event) {
    keys.delete(keyName(event));
  }

  function click(event) {
    const rect = canvas.getBoundingClientRect();
    onClick(event.clientX - rect.left, event.clientY - rect.top);
  }

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', click);

  function read() {
    const thrust = keys.has('ArrowUp') || keys.has('w');
    const left = keys.has('ArrowLeft') || keys.has('a');
    const right = keys.has('ArrowRight') || keys.has('d');
    return { thrust, turn: (right ? 1 : 0) - (left ? 1 : 0) };
  }

  function consumePressed() {
    const out = new Set(pressed);
    pressed.clear();
    return out;
  }

  return { read, consumePressed };
}
