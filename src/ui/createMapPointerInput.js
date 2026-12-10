const TAP_SLOP = 6;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = event => ({ x: event.clientX, y: event.clientY });

// One recognizer owns ordinary mouse and touch input. Ignition and survivor
// inspection both consume its taps, never the release of a camera gesture.
export function createMapPointerInput(canvas, camera, host = canvas.ownerDocument?.defaultView) {
  const subscribers = new Set();
  const pointers = new Map();
  let tap = null, pinchDistance = 0, enabled = true;
  function down(event) {
    if (!enabled) return;
    if (event.button !== 0 || event.buttons !== 1 || event.ctrlKey || event.altKey
      || event.shiftKey || event.metaKey) {
      tap = null;
      return;
    }
    if (camera) event.stopImmediatePropagation();
    const current = point(event);
    if (pointers.size === 0 && event.isPrimary !== false) tap = current;
    else tap = null;
    pointers.set(event.pointerId, { start: current, last: current, moving: false });
    if (pointers.size === 2) pinchDistance = span();
    if (camera) {
      canvas.setPointerCapture(event.pointerId);
      if (event.pointerType !== 'touch') canvas.focus?.({ preventScroll: true });
    }
  }
  function span() {
    const [first, second] = pointers.values();
    return distance(first.last, second.last);
  }
  function move(event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    if (event.pointerType === 'mouse' && event.buttons !== 1) { cancel(); return; }
    const current = point(event);
    if (pointers.size > 1) {
      pointer.last = current;
      if (pointers.size === 2) {
        const next = span();
        if (next > 0 && pinchDistance > 0) camera?.pinch(next / pinchDistance);
        pinchDistance = next;
      }
      return;
    }
    if (!pointer.moving && distance(pointer.start, current) < TAP_SLOP) return;
    pointer.moving = true;
    tap = null;
    camera?.drag(current.x - pointer.last.x, current.y - pointer.last.y);
    pointer.last = current;
  }
  function end(event, allowTap) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const pending = tap;
    tap = null;
    pointers.delete(event.pointerId);
    if (pointers.size === 1) {
      const [remaining] = pointers.values();
      remaining.start = remaining.last;
      remaining.moving = false;
    }
    if (pointers.size === 2) pinchDistance = span();
    if (!allowTap || !pending || event.button !== 0 || distance(pending, point(event)) >= TAP_SLOP) return;
    const r = canvas.getBoundingClientRect?.();
    if (r && (event.clientX < r.left || event.clientX >= r.left + r.width
      || event.clientY < r.top || event.clientY >= r.top + r.height)) return;
    for (const subscriber of subscribers) subscriber(event);
  }
  function cancel() {
    tap = null;
    const ids = [...pointers.keys()];
    pointers.clear();
    for (const id of ids) if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  const listeners = [
    [canvas, 'pointerdown', down, Boolean(camera)], [canvas, 'pointermove', move],
    [canvas, 'pointerup', event => end(event, true)], [canvas, 'pointercancel', event => end(event, false)],
    [canvas, 'lostpointercapture', event => end(event, false)], [canvas, 'wheel', () => { tap = null; }],
    [canvas, 'pointerleave', event => { if (!canvas.hasPointerCapture?.(event.pointerId)) end(event, false); }],
  ];
  if (host) listeners.push([host, 'blur', cancel]);
  if (host && canvas.ownerDocument) listeners.push([canvas.ownerDocument, 'visibilitychange', () => {
    if (canvas.ownerDocument.hidden) cancel();
  }]);
  for (const [target, name, listener, capture] of listeners) target.addEventListener(name, listener, capture);
  return {
    listen(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
    cancel,
    setEnabled(value) { enabled = value; if (!value) cancel(); },
    dispose() {
      cancel();
      subscribers.clear();
      for (const [target, name, listener, capture] of listeners) target.removeEventListener(name, listener, capture);
    },
  };
}
