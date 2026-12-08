// Proximity scaling adapted from Daniel Prior's MIT-licensed Dock.
// License: public/media/dock/LICENSE.txt
export function enhanceDock(dock, reducedMotion) {
  const buttons = [...dock.querySelectorAll('.dock-app')];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let pointerX;
  let frame;

  function updateMagnification() {
    frame = undefined;
    const dockLeft = dock.getBoundingClientRect().left + dock.clientLeft;
    const icons = buttons.map(button => {
      const width = button.offsetWidth;
      const left = dockLeft + button.offsetLeft;
      const center = left + width / 2;
      const distance = Math.min(1, Math.abs(center - pointerX) / (width * 2.4));
      const growth = width * .85 * (1 + Math.cos(Math.PI * distance)) / 2;
      return { width, left, growth };
    });

    // Reserve the extra width for each icon and pin the row at the pointer.
    const extraWidth = icons.reduce((total, icon) => total + icon.growth, 0);
    const first = icons[0];
    const last = icons.at(-1);
    const rowWidth = last.left + last.width - first.left;
    const margin = 10;
    const room = Math.max(0, innerWidth - margin * 2 - rowWidth);
    const fit = extraWidth ? Math.min(1, room / extraWidth) : 1;
    const anchorGrowth = icons.reduce((total, { left, width, growth }) => {
      const covered = Math.max(0, Math.min(1, (pointerX - left) / width));
      return total + covered * growth * fit;
    }, 0);
    let shift = Math.max(margin - first.left, Math.min(
      -anchorGrowth, innerWidth - margin - last.left - last.width - extraWidth * fit,
    ));

    buttons.forEach((button, index) => {
      const { width, growth } = icons[index];
      const expansion = growth * fit;
      button.style.setProperty('--dock-scale', 1 + expansion / width);
      button.style.setProperty('--dock-spread', `${shift + expansion / 2}px`);
      shift += expansion;
    });
  }

  function resetMagnification() {
    cancelAnimationFrame(frame);
    frame = undefined;
    for (const button of buttons) {
      button.style.removeProperty('--dock-scale');
      button.style.removeProperty('--dock-spread');
    }
  }

  dock.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches || event.pointerType !== 'mouse' ||
        dock.classList.contains('magnification-off')) return;
    pointerX = event.clientX;
    frame ??= requestAnimationFrame(updateMagnification);
  }, { passive: true });
  dock.addEventListener('pointerleave', resetMagnification);
  dock.addEventListener('pointercancel', resetMagnification);
  window.addEventListener('blur', resetMagnification);
  window.addEventListener('resize', resetMagnification);
  finePointer.addEventListener('change', resetMagnification);
  reducedMotion.addEventListener('change', resetMagnification);
}

export function revealPortfolio(reducedMotion) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.app-window, .desktop-photo-card');

  const observer = new IntersectionObserver((entries, activeObserver) => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      activeObserver.unobserve(entry.target);

      const target = entry.target.matches('.app-window')
        ? entry.target.querySelector('.window-content')
        : entry.target;
      if (reducedMotion.matches || !target.animate || target.contains(document.activeElement)) continue;

      const photo = target.matches('.desktop-photo-card');
      target.animate([
        {
          opacity: 0.35, translate: '0 14px', scale: photo ? '.91' : '.98',
          rotate: photo ? '-3deg' : '0deg', filter: photo ? 'blur(4px)' : 'none',
        },
        { opacity: 1, translate: '0 0', scale: '1', rotate: '0deg', filter: 'none' },
      ], {
        duration: 560, delay: Math.min(order++ * 55, 150),
        fill: 'backwards', easing: 'cubic-bezier(.16, 1, .3, 1)',
      });
    }
  }, { threshold: 0.08 });

  for (const target of targets) observer.observe(target);
}

export function enhancePortrait(reducedMotion) {
  const header = document.querySelector('.desktop-welcome');
  const portrait = header?.querySelector('.hero-portrait');
  if (!portrait) return;

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let frame;
  let pointerX;
  let pointerY;

  function followPointer() {
    frame = undefined;
    const { left, top, width, height } = header.getBoundingClientRect();
    const tilt = (pointer, start, size) => Math.max(-1, Math.min(1, (pointer - start) / size * 2 - 1)) * 4;
    portrait.style.setProperty('--portrait-yaw', `${tilt(pointerX, left, width)}deg`);
    portrait.style.setProperty('--portrait-pitch', `${-tilt(pointerY, top, height)}deg`);
  }

  function reset() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    portrait.style.removeProperty('--portrait-yaw');
    portrait.style.removeProperty('--portrait-pitch');
  }

  header.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches || event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    frame ??= requestAnimationFrame(followPointer);
  }, { passive: true });
  header.addEventListener('pointerleave', reset);
  header.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  finePointer.addEventListener('change', reset);
  reducedMotion.addEventListener('change', reset);
}

export function enhanceBackgroundDots(reducedMotion) {
  const dots = document.querySelector('.desktop-dots');
  if (!dots) return;

  const area = dots.parentElement;
  let pointer;
  let frame;

  function paint() {
    frame = undefined;
    const { left, top, right, bottom } = dots.getBoundingClientRect();
    const { x, y } = pointer;
    if (x < left || x > right || y < top || y > bottom) {
      reset();
      return;
    }
    dots.style.setProperty('--dots-x', `${x - left}px`);
    dots.style.setProperty('--dots-y', `${y - top}px`);
    dots.classList.add('desktop-dots-active');
  }

  function schedule() {
    if (pointer) frame ??= requestAnimationFrame(paint);
  }

  function reset() {
    pointer = undefined;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    dots.classList.remove('desktop-dots-active');
  }

  area.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }, { passive: true });
  area.addEventListener('pointerleave', reset);
  area.addEventListener('pointercancel', reset);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  reducedMotion.addEventListener('change', reset);
}
