export /** Pointer-driven inspection shared by the desktop and web box viewers. */
function bindBoxTurn(scene, box, describe, options = {}) {
  const rest = 14;
  let back = false, angle = rest, drag = null, suppress = false;
  const face = (rear) => box.querySelector(rear ? '[data-box-back]' : '[data-box-front]');
  const ratios = [2 / 3, 2 / 3];
  function fit() {
    if (options.fixedRatio) return;
    for (const rear of [false, true]) {
      const img = face(rear)?.querySelector('img');
      ratios[Number(rear)] = img?.naturalWidth > 0 && img.naturalHeight > 0
        ? img.naturalWidth / img.naturalHeight : 2 / 3;
    }
    const rear = Math.cos(angle * Math.PI / 180) < 0;
    box.style.setProperty('--box-ratio', String(ratios[Number(rear)]));
  }
  function set(angleNext) {
    angle = angleNext;
    box.style.setProperty('--box-turn', angle + 'deg');
    fit();
  }
  function target(sign) {
    const standard = back ? rest : 180 - rest;
    const turns = (standard - angle) / 360;
    return standard - 360 * (sign > 0 ? Math.floor(turns) : Math.ceil(turns));
  }
  function settle(commit, dest) {
    if (commit) back = !back;
    delete box.dataset.grabbing;
    set(dest);
    describe(back);
  }
  function flip() {
    if (drag) return;
    const dest = target(back ? -1 : 1);
    settle(true, dest);
  }
  function down(e) {
    if (drag || !e.isPrimary || e.button !== 0 || !box.contains(e.target)) return;
    suppress = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: angle,
      plus: target(1), minus: target(-1), active: false, distance: 0 };
    // Do not capture until movement is horizontal. A vertical swipe still scrolls the dialog.
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 6) return;
      drag.active = true;
      suppress = true;
      options.onDrag?.();
      scene.setPointerCapture(e.pointerId);
      box.dataset.grabbing = '';
    }
    drag.distance = dx;
    const range = dx >= 0 ? drag.plus - drag.origin : drag.origin - drag.minus;
    const travel = Math.max(options.fixedRatio ? 63 : 120, box.offsetWidth * .72);
    set(drag.origin + Math.sign(dx) * Math.min(range, Math.abs(dx) / travel * range));
  }
  function end(e) {
    // Touch starts captured by the art; moving capture to the scene isn't a canceled drag.
    if (e.type === 'lostpointercapture' && e.target !== scene) return;
    if (!drag || drag.id !== e.pointerId) return;
    const { active, origin, distance, plus, minus } = drag;
    drag = null;
    const commit = active && e.type === 'pointerup' && Math.abs(distance) >= Math.max(options.fixedRatio ? 24 : 40, box.offsetWidth * .22);
    settle(commit, commit ? distance > 0 ? plus : minus : origin);
  }
  function leave() { if (drag && !drag.active) drag = null; }
  function noNative(e) { e.preventDefault(); }
  const listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', end], ['pointercancel', end],
    ['lostpointercapture', end], ['pointerleave', leave], ['dragstart', noNative], ['load', fit], ['error', fit]];
  for (const [event, fn] of listeners) scene.addEventListener(event, fn, true);
  set(rest);
  return { flip, shouldSuppressClick(event) { const blocked = suppress && event.detail !== 0; suppress = false; return blocked; }, destroy() {
    for (const [event, fn] of listeners) scene.removeEventListener(event, fn, true);
    if (drag && scene.hasPointerCapture(drag.id)) scene.releasePointerCapture(drag.id);
    drag = null;
    delete box.dataset.grabbing;
    box.style.removeProperty('--box-ratio');
    box.style.removeProperty('--box-turn');
  } };
}
