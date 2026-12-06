const accentKey = 'portfolio-accent';
const dockKey = 'portfolio-dock-magnification';
const defaultAccent = '#ff827c';

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Apply for this visit anyway. */ }
}

export function readSettings() {
  const accent = read(accentKey);
  return {
    accent: /^#[0-9a-f]{6}$/i.test(accent ?? '') ? accent : defaultAccent,
    magnification: read(dockKey) !== 'off',
  };
}

export function applySettings({ accent, magnification }) {
  document.documentElement.style.setProperty('--portfolio-accent', accent);
  document.querySelector('.dock').classList.toggle('magnification-off', !magnification);
}

export function saveSettings(settings) {
  applySettings(settings);
  store(accentKey, settings.accent);
  store(dockKey, settings.magnification ? 'on' : 'off');
}

export function resetSettings() {
  const settings = { accent: defaultAccent, magnification: true };
  saveSettings(settings);
  return settings;
}
