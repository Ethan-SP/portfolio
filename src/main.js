import './activity.js';
import './vendor/liquid-glass/liquidGlass.js';
import {projects,photos} from './content.js';
import { enhanceDock, revealPortfolio } from './desktop-motion.js';

const projectList=document.querySelector('#project-list');
const photoWindow=document.querySelector('#photo-window-grid');
const detailWindow=document.querySelector('.project-detail-window');
const detailContent=document.querySelector('#project-detail-content');
let topZ=10;
const stacked = matchMedia('(max-width: 900px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function imageSources(url, sizes) {
  if (!url.startsWith('/media/') || !url.endsWith('-960.webp')) return '';
  return `srcset="${safe(url.replace('-960.webp', '-480.webp'))} 480w, ${safe(url)} 960w" sizes="${sizes}"`;
}

const safe=(value='')=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const iconFor=(type='')=>/CIRCUIT|EMBEDDED|HARDWARE/i.test(type)?'⌁':/CODE|SOFTWARE/i.test(type)?'⌘':'▣';

projects.forEach((project,index)=>{
  const row=document.createElement('button');row.className='project-row';row.type='button';row.dataset.project=String(index);
  row.innerHTML=`<span class="file-icon">${iconFor(project.type)}</span><span class="file-copy"><b>${safe(project.title)}</b><small>${safe(project.type)} · ${safe(project.year)}</small></span><span class="row-chevron">›</span>`;
  projectList.append(row);
});

photos.forEach(photo=>{
  const card=document.createElement('figure');card.className='desktop-photo-card';
  card.innerHTML=`<img src="${safe(photo.image)}" alt="${safe(photo.alt)}" loading="lazy" decoding="async" ${imageSources(photo.image, '(max-width: 900px) 45vw, 250px')}><figcaption><b>${safe(photo.title)}</b><span>${safe(photo.place)}</span></figcaption>`;
  photoWindow.append(card);
});

function focusWindow(win){topZ+=1;win.style.zIndex=String(topZ);document.querySelectorAll('.app-window').forEach(item=>item.classList.toggle('window-active',item===win))}
function openWindow(name) {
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
  restoreWindow(win.querySelector('.maximize-window'));
  syncDock();
}
function showProject(index){const p=projects[index];if(!p)return;detailWindow.hidden=false;detailWindow.style.display='';detailWindow.classList.remove('minimized');detailContent.innerHTML=`<img class="detail-image" decoding="async" ${imageSources(p.image, '(max-width: 900px) 95vw, 520px')} src="${safe(p.image)}" alt="${safe(p.alt)}"><div class="detail-body"><p class="profile-label">${safe(p.type)} · ${safe(p.year)}</p><h3>${safe(p.title)}</h3><p>${safe(p.description)}</p>${p.url?`<a class="mail-button" href="${safe(p.url)}" target="_blank" rel="noopener noreferrer">View project <span>↗</span></a>`:''}</div>`;openWindow('detail')}

projectList.addEventListener('click',event=>{const row=event.target.closest('[data-project]');if(row)showProject(Number(row.dataset.project))});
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
    const name = win.dataset.window === 'detail' ? 'projects' : win.dataset.window;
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
  const after = win.getBoundingClientRect();
  if (!before.width || !before.height || !after.width || !after.height) return;

  const animation = win.animate([
    {
      transformOrigin: 'top left',
      translate: `${before.left - after.left}px ${before.top - after.top}px`,
      scale: `${before.width / after.width} ${before.height / after.height}`,
    },
    { transformOrigin: 'top left', translate: '0px 0px', scale: '1 1' },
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
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') &&
      document.querySelector('#menubar-dropdown').hidden) {
    const expandedButton = document.querySelector('.app-window.maximized .maximize-window');
    if (expandedButton) toggleExpandedWindow(expandedButton);
  }
});
document.querySelectorAll('.app-window').forEach(win=>win.addEventListener('pointerdown',()=>focusWindow(win)));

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
    const rect=win.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;handle.setPointerCapture(event.pointerId);
    const move=e=>{win.style.width=`${Math.max(300,rect.width+e.clientX-startX)}px`;win.style.height=`${Math.max(220,rect.height+e.clientY-startY)}px`};
    const done=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',done)};
    handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',done);
  }));
}

const menu = document.querySelector('#menubar-dropdown');
const menuBar = document.querySelector('.menubar');
const nameButton = menuBar.querySelector('.menu-name');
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
  let used = nameButton.offsetWidth;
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

const appearance = document.querySelector('.appearance-panel');
const settingsSearch = appearance.querySelector('#settings-search');
const settingsCategories = [...appearance.querySelectorAll('[data-settings-pane]')];
const magnification = appearance.querySelector('#dock-magnification');
const magnificationKey = 'portfolio-dock-magnification';

function selectSettingsPane(selected) {
  for (const category of settingsCategories) {
    const active = category === selected;
    if (active) category.setAttribute('aria-current', 'true');
    else category.removeAttribute('aria-current');
    document.getElementById(category.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const category of settingsCategories) {
  category.addEventListener('click', () => selectSettingsPane(category));
}

settingsSearch.addEventListener('input', () => {
  const query = settingsSearch.value.trim().toLowerCase();
  for (const category of settingsCategories) {
    const pane = document.getElementById(category.getAttribute('aria-controls'));
    category.hidden = !`${category.textContent} ${pane.textContent}`.toLowerCase().includes(query);
  }
  appearance.querySelector('.settings-search-empty').hidden =
    settingsCategories.some(category => !category.hidden);
});
settingsSearch.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  const firstMatch = settingsCategories.find(category => !category.hidden);
  if (!firstMatch) return;
  selectSettingsPane(firstMatch);
  firstMatch.focus();
});

try { magnification.checked = localStorage.getItem(magnificationKey) !== 'off'; }
catch { /* Use the default when storage is unavailable. */ }
function applyMagnification() {
  launcher.classList.toggle('magnification-off', !magnification.checked);
}
magnification.addEventListener('change', () => {
  applyMagnification();
  try { localStorage.setItem(magnificationKey, magnification.checked ? 'on' : 'off'); }
  catch { /* The preference still applies to this page. */ }
});
applyMagnification();

const accentInput = document.querySelector('#accent-color');
const presets = [...document.querySelectorAll('[data-accent]')];

function applyAccent(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  document.documentElement.style.setProperty('--portfolio-accent', color);
  accentInput.value = color;
  for (const button of presets) {
    button.setAttribute('aria-pressed', String(button.dataset.accent === color));
  }
  try { localStorage.setItem('portfolio-accent', color); } catch { /* Storage can be disabled. */ }
}

for (const button of presets) {
  button.style.setProperty('--swatch', button.dataset.accent);
  button.addEventListener('click', () => applyAccent(button.dataset.accent));
}
accentInput.addEventListener('input', () => applyAccent(accentInput.value));
try { applyAccent(localStorage.getItem('portfolio-accent') || accentInput.value); }
catch { applyAccent(accentInput.value); }
for (const button of document.querySelectorAll('#open-appearance, #menu-appearance')) {
  button.addEventListener('click', () => appearance.showModal());
}

const search = document.querySelector('.portfolio-search');
const searchInput = search.querySelector('input');
const searchResults = search.querySelector('.search-results');
const searchEmpty = search.querySelector('.search-empty');
const searchableItems = [
  ['Work', 'projects', 'App'],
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
    window.scrollTo({ top: 0 });
    return;
  }
  if (action === 'organize') organizeWindows();
  else if (action === 'appearance') appearance.showModal();
  else if (action === 'all') {
    document.querySelectorAll('.app-window:not(.project-detail-window)').forEach(win => {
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
revealPortfolio(reducedMotion);
