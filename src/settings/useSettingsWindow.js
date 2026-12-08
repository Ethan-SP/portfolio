import { useEffect, useRef } from 'react';

const desktop = '(min-width: 611px)';
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function useSettingsWindow(dialog, expanded) {
  const gesture = useRef(null);

  function stop() {
    const current = gesture.current;
    gesture.current = null;
    if (current?.handle.hasPointerCapture(current.id)) {
      current.handle.releasePointerCapture(current.id);
    }
    dialog.classList.remove('settings-moving');
  }

  useEffect(() => {
    window.addEventListener('resize', stop);
    dialog.addEventListener('close', stop);
    return () => {
      stop();
      window.removeEventListener('resize', stop);
      dialog.removeEventListener('close', stop);
    };
  }, [dialog, expanded]);

  function start(event, resizing) {
    if (expanded || gesture.current || event.button !== 0 || !event.isPrimary ||
        !window.matchMedia(desktop).matches || event.target.closest('button, input, a')) return;

    const handle = event.currentTarget;
    const bounds = dialog.querySelector('.settings-window-bounds').getBoundingClientRect();
    gesture.current = {
      id: event.pointerId, handle, resizing, bounds,
      rect: dialog.getBoundingClientRect(), x: event.clientX, y: event.clientY,
    };
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function move(event) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const { rect, bounds, resizing } = current;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!dialog.classList.contains('settings-moving') && Math.hypot(dx, dy) < 3) return;

    const width = resizing ? clamp(rect.width + dx, Math.min(580, bounds.right - rect.left), bounds.right - rect.left) : rect.width;
    const height = resizing ? clamp(rect.height + dy, Math.min(320, bounds.bottom - rect.top), bounds.bottom - rect.top) : rect.height;
    const left = clamp(rect.left + (resizing ? 0 : dx), bounds.left, bounds.right - width);
    const top = clamp(rect.top + (resizing ? 0 : dy), bounds.top, bounds.bottom - height);

    dialog.style.setProperty('--settings-x', `${left}px`);
    dialog.style.setProperty('--settings-y', `${top}px`);
    dialog.style.setProperty('--settings-width', `${width}px`);
    dialog.style.setProperty('--settings-height', `${height}px`);
    dialog.classList.add('settings-positioned', 'settings-moving');
  }

  function end(event) {
    if (gesture.current?.id === event.pointerId) stop();
  }

  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };
  return {
    drag: { ...handlers, onPointerDown: event => start(event, false) },
    resize: { ...handlers, onPointerDown: event => start(event, true) },
  };
}
