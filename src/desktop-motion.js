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
    const geometry = buttons.map(button => ({
      width: button.offsetWidth,
      center: dockLeft + button.offsetLeft + button.offsetWidth / 2,
    }));

    buttons.forEach((button, index) => {
      const { width, center } = geometry[index];
      const distance = center - pointerX;
      const falloff = 1 - Math.min(Math.abs(distance) / (width * 2.5), 1);
      button.style.setProperty('--dock-scale', 1 + 0.48 * falloff ** 2);
      const spread = Math.max(-1, Math.min(1, distance / 35)) * 15 * falloff;
      button.style.setProperty('--dock-spread', `${spread}px`);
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
    if (!finePointer.matches || reducedMotion.matches || event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    frame ??= requestAnimationFrame(updateMagnification);
  }, { passive: true });
  dock.addEventListener('pointerleave', resetMagnification);
  finePointer.addEventListener('change', resetMagnification);
  reducedMotion.addEventListener('change', resetMagnification);
}

export function revealPortfolio(reducedMotion) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.app-window:not(.project-detail-window), .desktop-photo-card');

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
