import { applySettings, readSettings, saveSettings } from './settings/preferences.js';
import './activity.js';
import './vendor/liquid-glass/liquidGlass.js';
import { projects } from './content.js';
import { enhanceBackgroundDots, enhanceDock, enhancePortrait, revealPortfolio } from './desktop-motion.js';

let topZ = 10;
let focusedWindow = null;
const appWindows = [...document.querySelectorAll('.app-window')];
const stacked = matchMedia('(max-width: 900px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const safe=(value='')=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const finderMount = document.querySelector('.finder-app-mount');
let finderModule;
function loadFinder() {
  finderModule ??= import('./finder/FinderApp.jsx')
    .then(({ mountFinder }) => {
      finderMount.textContent = '';
      mountFinder(finderMount);
      return true;
    })
    .catch(error => {
      finderModule = undefined;
      finderMount.textContent = 'Finder could not load. Reopen the app to retry.';
      console.error(error);
      return false;
    });
  return finderModule;
}
const finderObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    loadFinder();
    finderObserver.disconnect();
  }
});
finderObserver.observe(finderMount);

const photosMount = document.querySelector('.photos-app-mount');
let photosModule;
function loadPhotos() {
  photosModule ??= import('./photos/PhotosApp.jsx')
    .then(({ mountPhotos }) => mountPhotos(photosMount))
    .catch(() => {
      photosModule = undefined;
      photosMount.textContent = 'Photos could not load. Reopen the app to retry.';
    });
}
const photosObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    loadPhotos();
    photosObserver.disconnect();
  }
});
photosObserver.observe(photosMount);

const notesMount = document.querySelector('.notes-app-mount');
let notesModule;
function loadNotes() {
  notesModule ??= import('./notes/NotesApp.jsx')
    .then(({ mountNotes }) => mountNotes(notesMount))
    .catch(() => {
      notesModule = undefined;
      notesMount.textContent = 'Notes could not load. Reopen the app to retry.';
    });
}
const notesObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    loadNotes();
    notesObserver.disconnect();
  }
});
notesObserver.observe(notesMount);

const contactsMount = document.querySelector('.contacts-app-mount');
let contactsModule;
function loadContacts() {
  contactsModule ??= import('./contacts/ContactsApp.jsx')
    .then(({ mountContacts }) => mountContacts(contactsMount))
    .catch(() => {
      contactsModule = undefined;
      contactsMount.textContent = 'Contacts could not load. Reopen the app to retry.';
    });
}
const contactsObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    loadContacts();
    contactsObserver.disconnect();
  }
});
contactsObserver.observe(contactsMount);

function setFocusedWindow(win) {
  focusedWindow = win;
  syncFocusedApp();
}

function focusWindow(win) {
  if (focusedWindow === win) return;
  win.style.zIndex = String(++topZ);
  setFocusedWindow(win);
}

function focusNextWindow(win) {
  if (focusedWindow !== win) return;
  const next = appWindows.filter(item => !item.hidden && !item.classList.contains('minimized') && !item.dataset.minimizing)
    .reduce((front, item) => !front || Number(item.style.zIndex) > Number(front.style.zIndex) ? item : front, null);
  setFocusedWindow(next);
}

function openWindow(name) {
  if (name === 'projects') loadFinder();
  if (name === 'photos') loadPhotos();
  if (name === 'about') loadNotes();
  if (name === 'contact') loadContacts();
  const win = document.querySelector(`[data-window="${name}"]`);
  if (!win || win.dataset.minimizing) return;
  const expanded = document.querySelector('.app-window.maximized');
  if (expanded && expanded !== win) restoreWindow(expanded.querySelector('.maximize-window'));

  win.hidden = false;
  win.classList.remove('minimized');
  win.style.display = '';
  focusWindow(win);
  syncDock();
  const titleBar = win.querySelector('.window-titlebar');
  const { top, bottom } = titleBar.getBoundingClientRect();
  if (!win.classList.contains('maximized') &&
      (stacked.matches || top < document.querySelector('.menubar').offsetHeight || bottom > innerHeight - 100)) {
    titleBar.scrollIntoView({ block: 'start' });
  }
}

function closeWindow(win) {
  win.hidden = true;
  focusNextWindow(win);
  restoreWindow(win.querySelector('.maximize-window'));
  syncDock();
}
async function showProject(index) {
  if (!projects[index]) return;
  openWindow('projects');
  if (await loadFinder()) finderMount.dispatchEvent(new CustomEvent('finder-preview', { detail: `project-${index}` }));
}

document.querySelectorAll('.close-window').forEach(button=>button.addEventListener('click',()=>closeWindow(button.closest('.app-window'))));
const launcher = document.querySelector('.dock');
const dockEdge = document.querySelector('.dock-edge');
const dockApps = [...launcher.querySelectorAll('[data-open]')];

for (const button of dockApps) {
  button.addEventListener('click', () => openWindow(button.dataset.open));
}
enhanceDock(launcher, reducedMotion);

function syncDock() {
  const expanded = document.querySelector('.app-window.maximized:not([hidden])');
  document.documentElement.classList.toggle('workspace-scroll-locked', Boolean(expanded));
  launcher.classList.toggle('auto-hidden', Boolean(expanded));
  launcher.classList.remove('edge-revealed');
  dockEdge.hidden = !expanded;

  for (const button of dockApps) {
    const win = document.querySelector(`[data-window="${button.dataset.open}"]`);
    button.classList.toggle('is-open', !win.hidden && !win.classList.contains('minimized'));
  }
}
function revealDock() {
  launcher.classList.add('edge-revealed');
}
dockEdge.addEventListener('pointerenter', revealDock);
dockEdge.addEventListener('click', revealDock);
document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !launcher.classList.contains('auto-hidden')) return;
  if (event.clientY >= innerHeight - 12 || launcher.contains(event.target)) revealDock();
  else if (event.clientY < innerHeight - 100) launcher.classList.remove('edge-revealed');
}, { passive: true });
document.addEventListener('pointerdown', event => {
  if (!launcher.contains(event.target) && !dockEdge.contains(event.target)) {
    launcher.classList.remove('edge-revealed');
  }
});

for (const button of document.querySelectorAll('.minimize-window')) {
  button.addEventListener('click', async () => {
    const win = button.closest('.app-window');
    if (win.dataset.minimizing) return;
    win.dataset.minimizing = 'true';
    const name = win.dataset.window;
    const appButton = launcher.querySelector(`[data-open="${name}"]`);
    if (appButton && !reducedMotion.matches && win.animate) {
      const from = win.getBoundingClientRect();
      const icon = appButton.querySelector('.dock-icon').getBoundingClientRect();
      const base = launcher.getBoundingClientRect();
      const dockOffset = launcher.classList.contains('auto-hidden') &&
        !launcher.classList.contains('edge-revealed')
        ? base.bottom - (innerHeight - parseFloat(getComputedStyle(launcher).bottom))
        : 0;
      const x = icon.left + icon.width / 2 - from.left;
      const y = icon.top + icon.height / 2 - dockOffset - from.top;
      const animation = win.animate([
        { transformOrigin: 'top left', transform: 'none', opacity: 1 },
        { transformOrigin: 'top left', transform: `translate(${x}px, ${y}px) scale(.04)`, opacity: 0 },
      ], { duration: 360, easing: 'cubic-bezier(.35,.02,.6,1)' });
      await animation.finished.catch(() => {});
    }
    delete win.dataset.minimizing;
    restoreWindow(win.querySelector('.maximize-window'));
    win.classList.add('minimized');
    win.style.display = 'none';
    focusNextWindow(win);
    syncDock();
    appButton?.focus({ preventScroll: true });
  });
}
const maximizeButtons = document.querySelectorAll('.maximize-window');
function restoreWindow(button) {
  button.closest('.app-window').classList.remove('maximized');
  button.setAttribute('aria-label', 'Expand window');
}
const windowResizeAnimations = new WeakMap();

function toggleExpandedWindow(button) {
  const win = button.closest('.app-window');
  const before = win.getBoundingClientRect();
  windowResizeAnimations.get(win)?.cancel();
  const wasExpanded = win.classList.contains('maximized');

  maximizeButtons.forEach(restoreWindow);
  if (!wasExpanded) {
    win.classList.add('maximized');
    button.setAttribute('aria-label', 'Restore window size');
  }
  focusWindow(win);
  syncDock();

  if (reducedMotion.matches || !win.animate) return;
  const { left, top } = win.getBoundingClientRect();
  const after = { left, top, width: win.offsetWidth, height: win.offsetHeight };
  const endScale = getComputedStyle(win).getPropertyValue('--window-focus-scale').trim() || '1';
  if (!before.width || !before.height || !after.width || !after.height) return;

  const animation = win.animate([
    {
      transformOrigin: 'top left',
      translate: `${before.left - after.left}px ${before.top - after.top}px`,
      scale: `${before.width / after.width} ${before.height / after.height}`,
    },
    { transformOrigin: 'top left', translate: '0px 0px', scale: endScale },
  ], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  windowResizeAnimations.set(win, animation);
}

for (const button of maximizeButtons) {
  restoreWindow(button);
  button.addEventListener('click', () => toggleExpandedWindow(button));
}
stacked.addEventListener('change', () => { maximizeButtons.forEach(restoreWindow); syncDock(); });
syncDock();
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open], .control-center:popover-open') &&
      document.querySelector('#menubar-dropdown').hidden) {
    const expandedButton = document.querySelector('.app-window.maximized .maximize-window');
    if (expandedButton) toggleExpandedWindow(expandedButton);
  }
});
for (const win of appWindows) {
  win.addEventListener('pointerdown', () => focusWindow(win));
  win.addEventListener('focusin', () => focusWindow(win));
}

// Desktop window dragging and resizing; touch devices retain a readable stacked workspace.
{
  for (const bar of document.querySelectorAll('.window-titlebar')) {
    bar.addEventListener('pointerdown', event => {
      if (stacked.matches || !event.isPrimary || event.button !== 0 ||
          event.target.closest('button') || bar.hasPointerCapture(event.pointerId)) return;

      const win = bar.closest('.app-window');
      if (win.classList.contains('maximized') || windowResizeAnimations.get(win)?.playState === 'running') return;

      const workspace = win.offsetParent;
      const start = workspace.getBoundingClientRect();
      const style = getComputedStyle(win);
      const left = parseFloat(style.left);
      const top = parseFloat(style.top);
      const pointerId = event.pointerId;
      let dragged = false;

      event.preventDefault();
      win.classList.add('is-dragging');
      bar.setPointerCapture(pointerId);

      const move = next => {
        if (next.pointerId !== pointerId) return;
        const bounds = workspace.getBoundingClientRect();
        const dx = next.clientX - event.clientX + start.left - bounds.left;
        const dy = next.clientY - event.clientY + start.top - bounds.top;
        if (!dragged && Math.hypot(dx, dy) < 2) return;

        dragged = true;
        win.style.left = `${left + dx}px`;
        win.style.top = `${top + dy}px`;
        win.style.right = 'auto';
        win.style.bottom = 'auto';
      };
      const finish = next => {
        if (next.pointerId !== pointerId) return;
        win.classList.remove('is-dragging');
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('lostpointercapture', finish);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('lostpointercapture', finish);
    });
  }
  document.querySelectorAll('.resize-handle').forEach(handle=>handle.addEventListener('pointerdown',event=>{
    if(stacked.matches)return;
    const win=handle.closest('.app-window');if(win.classList.contains('maximized'))return;event.preventDefault();event.stopPropagation();focusWindow(win);
    const width=win.offsetWidth,height=win.offsetHeight,startX=event.clientX,startY=event.clientY;handle.setPointerCapture(event.pointerId);
    const move=e=>{win.style.width=`${Math.max(300,width+e.clientX-startX)}px`;win.style.height=`${Math.max(220,height+e.clientY-startY)}px`};
    const done=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',done)};
    handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',done);
  }));
}

const menu = document.querySelector('#menubar-dropdown');
const menuBar = document.querySelector('.menubar');
const nameButton = menuBar.querySelector('.menu-name');
const appleMark = menuBar.querySelector('.apple-mark');
const portfolioName = nameButton.textContent;
const trailingButtons = [...menuBar.querySelectorAll('.menu-left button')].filter(button => button !== nameButton);
let activeMenuButton;

function closeMenu() {
  menu.hidden = true;
  activeMenuButton?.setAttribute('aria-expanded', 'false');
  activeMenuButton = undefined;
}

const menuOptions = {
  work: [['All projects', 'projects'], ...projects.map((project, index) => [project.title, `project-${index}`])],
  view: [['Organize Windows', 'organize'], ['Show all windows', 'all'], ['Close all windows', 'close']],
  help: [['Use the Dock to browse', 'noop']],
};

function renderMenu(options) {
  menu.innerHTML = options.filter(([, action]) => action !== 'organize' || !stacked.matches).map(([label, value]) =>
    `<button data-menu-action="${value}">${safe(label)}</button>`).join('');
  menu.hidden = false;
  const left = activeMenuButton.getBoundingClientRect().left;
  menu.style.left = `${Math.max(8, Math.min(left, innerWidth - menu.offsetWidth - 8))}px`;
  menu.querySelector('button').focus();
}

function nameMenuOptions() {
  return [
    ...trailingButtons.filter(button => button.hidden).map(button => [
      button.textContent.trim(),
      button.dataset.action || `submenu-${button.dataset.menu}`,
    ]),
    ['Back to desktop', 'home'],
  ];
}

for (const button of [nameButton, ...trailingButtons]) {
  if (button.dataset.action) {
    button.addEventListener('click', () => {
      closeMenu();
      runMenuAction(button.dataset.action);
    });
    continue;
  }
  button.setAttribute('aria-controls', menu.id);
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => {
    const wasOpen = activeMenuButton === button;
    closeMenu();
    if (wasOpen) return;
    activeMenuButton = button;
    button.setAttribute('aria-expanded', 'true');
    renderMenu(button === nameButton ? nameMenuOptions() : menuOptions[button.dataset.menu]);
  });
}

function layoutMenuBar() {
  const styles = getComputedStyle(menuBar);
  const gap = parseFloat(getComputedStyle(nameButton.parentElement).columnGap) || 0;
  const available = menuBar.clientWidth - parseFloat(styles.paddingLeft) -
    parseFloat(styles.paddingRight) - document.querySelector('.menu-right').offsetWidth - 24;
  let used = appleMark.offsetWidth + gap + nameButton.offsetWidth;
  let overflow = menuBar.clientWidth <= 360;
  for (const button of trailingButtons) {
    const wasHidden = button.hidden;
    button.hidden = false;
    used += button.offsetWidth + gap;
    overflow ||= used > available;
    button.hidden = overflow;
    if (wasHidden !== overflow && activeMenuButton) closeMenu();
  }
}
layoutMenuBar();
const menuLayoutObserver = new ResizeObserver(layoutMenuBar);
menuLayoutObserver.observe(menuBar);
menuLayoutObserver.observe(menuBar.querySelector('.menu-right'));

applySettings(readSettings());
const settingsDialog = document.querySelector('.system-settings-dialog');
let settingsModule;

function syncFocusedApp() {
  for (const item of appWindows) {
    item.classList.toggle('window-active', item === focusedWindow && !settingsDialog.open);
  }
  const title = settingsDialog.open ? 'System Settings' : focusedWindow?.querySelector('.window-titlebar h2')?.textContent;
  const label = title || portfolioName;
  if (nameButton.textContent === label) return;
  closeMenu();
  nameButton.textContent = label;
  layoutMenuBar();
}

settingsDialog.addEventListener('close', syncFocusedApp);
settingsDialog.addEventListener('click', event => {
  if (event.target !== settingsDialog) return;
  const { left, right, top, bottom } = settingsDialog.getBoundingClientRect();
  if (event.clientX >= left && event.clientX < right &&
      event.clientY >= top && event.clientY < bottom) return;
  settingsDialog.close();
  setFocusedWindow(null);
});

document.querySelector('.desktop').addEventListener('click', event => {
  const background = event.target.matches('.desktop, .desktop-area, .window-area, .workspace-divider');
  const intro = event.target.closest('.desktop-welcome') &&
    !event.target.closest('a, button, input, select, textarea');
  if (background || intro) {
    setFocusedWindow(null);
  }
});

focusWindow(document.querySelector('[data-window="projects"]'));

async function openSystemSettings(pane) {
  try {
    settingsModule ??= import('./settings/SystemSettings.jsx');
    const { openSettings } = await settingsModule;
    openSettings(settingsDialog, pane);
    syncFocusedApp();
  } catch (error) {
    settingsModule = undefined;
    console.error('System Settings could not be opened.', error);
  }
}

document.querySelector('#open-appearance').addEventListener('click', () => openSystemSettings('general'));
const controlCenter = document.querySelector('#control-center');
const controlTrigger = document.querySelector('#menu-control-center');
const controlDock = document.querySelector('#control-dock');
const controlFullscreen = document.querySelector('#control-fullscreen');
const controlStatus = controlCenter.querySelector('.control-center-status');
const brightness = document.querySelector('#wallpaper-brightness');
const brightnessOutput = controlCenter.querySelector('output');

function positionControlCenter() {
  const trigger = controlTrigger.getBoundingClientRect();
  controlCenter.style.setProperty('--control-top', `${trigger.bottom + 6}px`);
  controlCenter.style.setProperty('--control-right', `${Math.max(12, innerWidth - trigger.right)}px`);
}

function updateFullscreenControl() {
  const fullscreen = Boolean(document.fullscreenElement);
  controlFullscreen.setAttribute('aria-pressed', String(fullscreen));
  controlFullscreen.disabled = !fullscreen && !document.fullscreenEnabled;
}

controlCenter.addEventListener('beforetoggle', event => {
  if (event.newState !== 'open') return;
  closeMenu();
  positionControlCenter();
  controlStatus.hidden = true;
  controlDock.setAttribute('aria-pressed', String(readSettings().magnification));
  updateFullscreenControl();
});
window.addEventListener('resize', () => {
  if (controlCenter.matches(':popover-open')) positionControlCenter();
});
document.addEventListener('fullscreenchange', updateFullscreenControl);

controlDock.addEventListener('click', () => {
  const settings = readSettings();
  settings.magnification = !settings.magnification;
  saveSettings(settings);
  controlDock.setAttribute('aria-pressed', String(settings.magnification));
});

controlFullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    controlStatus.textContent = 'Fullscreen is unavailable in this browser.';
    controlStatus.hidden = false;
  }
});

document.querySelector('#control-settings').addEventListener('click', () => {
  controlCenter.hidePopover();
  openSystemSettings('appearance');
});

brightness.addEventListener('input', () => {
  brightnessOutput.value = `${brightness.value}%`;
  document.documentElement.style.setProperty('--wallpaper-brightness', brightnessOutput.value);
});

const search = document.querySelector('.portfolio-search');
const searchInput = search.querySelector('input');
const searchResults = search.querySelector('.search-results');
const searchEmpty = search.querySelector('.search-empty');
const searchableItems = [
  ['Finder', 'projects', 'Work'],
  ['About Me', 'about', 'App'],
  ['Photography', 'photos', 'App'],
  ['Contact', 'contact', 'App'],
  ['Appearance', 'appearance', 'Settings'],
  ...projects.map((project, index) => [project.title, `project-${index}`, project.type]),
];

function updateSearchResults() {
  const query = searchInput.value.trim().toLowerCase();
  const matches = searchableItems.filter(([title, , type]) =>
    `${title} ${type}`.toLowerCase().includes(query));
  searchResults.innerHTML = matches.map(([title, action, type]) =>
    `<li><button type="button" data-search-action="${action}"><span>${safe(title)}</span><small>${safe(type)}</small></button></li>`
  ).join('');
  searchEmpty.hidden = matches.length > 0;
}

function selectSearchResult(button) {
  if (!button) return;
  search.close();
  runMenuAction(button.dataset.searchAction);
}

document.querySelector('#open-search').addEventListener('click', () => {
  searchInput.value = '';
  updateSearchResults();
  search.showModal();
});
searchInput.addEventListener('input', updateSearchResults);
searchInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') selectSearchResult(searchResults.querySelector('button'));
});
searchResults.addEventListener('click', event => selectSearchResult(event.target.closest('button')));

function organizeWindows() {
  if (stacked.matches) return;

  const workspace = document.querySelector('.window-area');
  maximizeButtons.forEach(restoreWindow);
  syncDock();

  const windows = [...workspace.querySelectorAll('.app-window:not([hidden]):not(.minimized)')]
    .filter(win => !win.dataset.minimizing)
    .map(win => {
      windowResizeAnimations.get(win)?.cancel();
      return { win, width: win.offsetWidth, height: win.offsetHeight };
    })
    .sort((a, b) => b.height - a.height);

  const gap = 24;
  const rows = [];
  let nextTop = 0;

  // Tallest first lets shorter windows fill space in any existing row.
  for (const { win, width, height } of windows) {
    let row = rows.find(candidate => candidate.nextLeft + width <= workspace.clientWidth);
    if (!row) {
      row = { top: nextTop, nextLeft: 0 };
      rows.push(row);
      nextTop += height + gap;
    }

    win.style.left = `${row.nextLeft}px`;
    win.style.top = `${row.top}px`;
    win.style.right = 'auto';
    win.style.bottom = 'auto';
    row.nextLeft += width + gap;
  }

  workspace.style.setProperty('--organized-height', `${nextTop}px`);
}

function runMenuAction(action) {
  if (action === 'home') {
    maximizeButtons.forEach(restoreWindow);
    syncDock();
    setFocusedWindow(null);
    window.scrollTo({ top: 0 });
    return;
  }
  if (action === 'organize') organizeWindows();
  else if (action === 'appearance') openSystemSettings('appearance');
  else if (action === 'all') {
    appWindows.forEach(win => {
      win.hidden = false;
      win.style.display = '';
      win.classList.remove('minimized');
    });
    syncDock();
  } else if (action === 'close') document.querySelectorAll('.app-window').forEach(closeWindow);
  else if (action.startsWith('project-')) showProject(Number(action.slice(8)));
  else if (action !== 'noop') openWindow(action);
}
menu.addEventListener('click', event => {
  const action = event.target.closest('[data-menu-action]')?.dataset.menuAction;
  if (!action) return;
  if (action === 'submenu-back') { renderMenu(nameMenuOptions()); return; }
  if (action.startsWith('submenu-')) {
    renderMenu([...menuOptions[action.slice(8)], ['Back', 'submenu-back']]);
    return;
  }
  const trigger = activeMenuButton;
  closeMenu();
  trigger?.focus();
  runMenuAction(action);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.menubar')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.hidden) return;
  const trigger = activeMenuButton;
  closeMenu();
  trigger?.focus();
});

const words = [
  'Web Apps',
  'Desktop Tools',
  'Hardware',
  'Silicon',
  'The Next Generation Of Microchips',
];
const typedWord = document.querySelector('#typed-word');
let wordIndex = 0;
let characterCount = words[0].length;
let deleting = true;
let typingTimer;

function typeNextCharacter() {
  if (reducedMotion.matches) return;
  const word = words[wordIndex];
  characterCount += deleting ? -1 : 1;
  typedWord.textContent = word.slice(0, characterCount);

  let delay = deleting ? 45 : 85;
  if (characterCount === 0) {
    wordIndex = (wordIndex + 1) % words.length;
    deleting = false;
    delay = 240;
  } else if (characterCount === word.length) {
    deleting = true;
    delay = 1800;
  }
  typingTimer = window.setTimeout(typeNextCharacter, delay);
}

function resetTyping() {
  window.clearTimeout(typingTimer);
  wordIndex = 0;
  characterCount = words[0].length;
  deleting = true;
  typedWord.textContent = words[0];
  if (!reducedMotion.matches) typingTimer = window.setTimeout(typeNextCharacter, 1800);
}
reducedMotion.addEventListener('change', resetTyping);
resetTyping();

const arizonaClock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'America/Phoenix',
});
const arizonaDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Phoenix',
});
function updateClock() {
  const now = new Date();
  document.querySelector('#menu-date').textContent = arizonaDate.format(now);
  const clock = document.querySelector('#menu-clock');
  clock.textContent = `${arizonaClock.format(now)} MST`;
  clock.dateTime = now.toISOString();
}
updateClock();
setInterval(updateClock, 30000);
enhanceBackgroundDots(reducedMotion);
enhancePortrait(reducedMotion);
revealPortfolio(reducedMotion);
