import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { ChevronLeft, ChevronRight, Contrast, Laptop, Minus, PanelBottom, Plus, RotateCcw, Search, Settings, X } from 'lucide-react';
import { accentPresets, generalGroups, profile, sidebarGroups } from './settingsConfig.js';
import { readSettings, resetSettings, saveSettings } from './preferences.js';
import { useSettingsWindow } from './useSettingsWindow.js';
import './settings.css';

const icons = { Contrast, Laptop, PanelBottom, RotateCcw, Settings };
const panes = new Map([...sidebarGroups.flat(), ...generalGroups.flat()]
  .map(([id, title, icon, color, description]) => [id, { id, title, icon, color, description }]));
const general = panes.get('general');

function Badge({ pane, large = false }) {
  const Icon = icons[pane.icon];
  return <span className={`settings-badge ${large ? 'settings-badge-large' : ''}`} data-tone={pane.color}>
    <Icon size={large ? 28 : 15} aria-hidden="true" />
  </span>;
}

function SidebarItem({ pane, active, navigate }) {
  return (
    <button type="button" className="settings-nav-item" aria-current={active ? 'page' : undefined}
      onClick={() => navigate(pane.id)}>
      <Badge pane={pane} />
      <span>{pane.title}</span>
    </button>
  );
}

function TrafficLights({ dialog, expanded, setExpanded, drag }) {
  return (
    <div className="settings-traffic" {...drag}>
      <button type="button" aria-label="Close Settings" data-light="close" onClick={() => dialog.close()}>
        <span><X size={9} aria-hidden="true" /></span>
      </button>
      <button type="button" aria-label="Minimize Settings" data-light="minimize" onClick={() => dialog.close('minimized')}>
        <span><Minus size={9} aria-hidden="true" /></span>
      </button>
      <button type="button" aria-label={expanded ? 'Restore Settings size' : 'Expand Settings'} data-light="expand"
        onClick={() => setExpanded(!expanded)}>
        <span><Plus size={9} aria-hidden="true" /></span>
      </button>
    </div>
  );
}

function Appearance({ preferences, update }) {
  return <>
    <div className="settings-accent-sample">
      <span>Building <strong>Hardware</strong></span>
      <span className="settings-preview-label">Preview</span>
    </div>
    <div className="settings-card">
      <div className="settings-control-row">
        <span id="settings-accent-label">Accent color</span>
        <div className="settings-swatches" role="group" aria-labelledby="settings-accent-label">
          {accentPresets.map(([label, color]) => <button key={color} type="button" aria-label={label}
            aria-pressed={preferences.accent === color} style={{ '--swatch': color }}
            onClick={() => update({ accent: color })} />)}
        </div>
      </div>
      <div className="settings-control-row">
        <label htmlFor="settings-custom-accent">Custom color</label>
        <input id="settings-custom-accent" type="color" value={preferences.accent}
          onChange={event => update({ accent: event.target.value })} />
      </div>
    </div>
  </>;
}

function PaneContent({ pane, navigate, preferences, update, onReset }) {
  if (pane.id === 'general') {
    return generalGroups.map(group => (
      <div className="settings-card" key={group[0][0]}>
        {group.map(([id, label]) => (
          <button className="settings-detail-row" type="button" key={id} onClick={() => navigate(id)}>
            <Badge pane={panes.get(id)} /><span>{label}</span><ChevronRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
    ));
  }
  if (pane.id === 'appearance') return <Appearance preferences={preferences} update={update} />;
  if (pane.id === 'dock') return (
    <div className="settings-card">
      <div className="settings-control-row">
        <label htmlFor="settings-magnification">Magnification</label>
        <input className="settings-switch" id="settings-magnification" type="checkbox" role="switch"
          checked={preferences.magnification} onChange={event => update({ magnification: event.target.checked })} />
      </div>
    </div>
  );
  if (pane.id === 'about') return (
    <dl className="settings-card">
      <div className="settings-control-row"><dt>Name</dt><dd>{profile.name}</dd></div>
      <div className="settings-control-row"><dt>Portfolio</dt><dd>{profile.title}</dd></div>
    </dl>
  );
  if (pane.id === 'reset') return <button className="settings-link" type="button" onClick={onReset}>Restore Defaults</button>;
  return null;
}

function SystemSettings({ dialog, initialPane }) {
  const [history, setHistory] = useState({ items: [initialPane], index: 0 });
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [preferences, setPreferences] = useState(readSettings);
  const [didReset, setDidReset] = useState(false);
  const content = useRef(null);
  const { drag, resize } = useSettingsWindow(dialog, expanded);
  const pane = panes.get(history.items[history.index]) ?? general;
  const isGeneralDetail = generalGroups.some(group => group.some(([id]) => id === pane.id));
  const activeCategory = isGeneralDetail ? 'general' : pane.id;

  useEffect(() => { content.current?.scrollTo(0, 0); }, [pane.id]);
  useEffect(() => { dialog.classList.toggle('settings-expanded', expanded); }, [dialog, expanded]);

  function navigate(id) {
    setHistory(previous => {
      if (previous.items[previous.index] === id) return previous;
      const items = [...previous.items.slice(0, previous.index + 1), id];
      return { items, index: items.length - 1 };
    });
    setShowSidebar(false);
    setDidReset(false);
  }

  function moveHistory(delta) {
    setHistory(previous => ({
      ...previous,
      index: Math.max(0, Math.min(previous.items.length - 1, previous.index + delta)),
    }));
    setDidReset(false);
  }

  function updatePreferences(changes) {
    const next = { ...preferences, ...changes };
    setPreferences(next);
    saveSettings(next);
  }

  const searchTerm = query.trim().toLowerCase();
  const visibleGroups = sidebarGroups.map(group => group.filter(([, title]) =>
    title.toLowerCase().includes(searchTerm)));

  return (
    <div className="settings-shell" tabIndex={-1} data-sidebar-visible={showSidebar}>
      <aside className="settings-split-sidebar" aria-label="System Settings categories">
        <TrafficLights dialog={dialog} expanded={expanded} setExpanded={setExpanded} drag={drag} />
        <label className="settings-search-field">
          <Search size={15} aria-hidden="true" />
          <input type="search" placeholder="Search" aria-label="Search settings" value={query}
            onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="settings-side-scroll">
          <nav aria-label="Categories">
            {visibleGroups.map((group, groupIndex) => group.length > 0 && (
              <div className="settings-nav-group" key={groupIndex}>
                {group.map(([id]) => <SidebarItem key={id} pane={panes.get(id)}
                  active={activeCategory === id} navigate={navigate} />)}
              </div>
            ))}
          </nav>
          {visibleGroups.every(group => !group.length) &&
            <p className="settings-no-results" role="status">No matching settings.</p>}
        </div>
      </aside>
      <section className="settings-main" aria-label={pane.title}>
        <header className="settings-toolbar" {...drag}>
          <button type="button" className="settings-mobile-nav" aria-expanded={showSidebar}
            onClick={() => setShowSidebar(!showSidebar)}>Categories</button>
          <div className="settings-history" role="group" aria-label="Navigation history">
            <button type="button" aria-label="Back" disabled={!history.index} onClick={() => moveHistory(-1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Forward" disabled={history.index === history.items.length - 1}
              onClick={() => moveHistory(1)}><ChevronRight size={18} aria-hidden="true" /></button>
          </div>
          <span className="settings-toolbar-title">{pane.title}</span>
          <button type="button" className="settings-mobile-close" aria-label="Close Settings"
            onClick={() => dialog.close()}><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="settings-pane-scroll" ref={content}>
          <div className="tw:flex tw:flex-col tw:items-center tw:text-center settings-pane-hero">
            <Badge pane={pane} large />
            <h2>{pane.title}</h2>
            <p>{pane.description}</p>
          </div>
          <PaneContent pane={pane} navigate={navigate} preferences={preferences} update={updatePreferences}
            onReset={() => { setPreferences(resetSettings()); setDidReset(true); }} />
          {didReset && <p role="status">Portfolio preferences restored.</p>}
        </div>
      </section>
      <div className="settings-window-bounds" aria-hidden="true" />
      <div className="settings-resize" aria-hidden="true" {...resize} />
    </div>
  );
}

let root;
let openCount = 0;
export function openSettings(dialog, pane) {
  if (dialog.open) return;
  root ??= createRoot(dialog);
  dialog.classList.remove('settings-expanded', 'settings-positioned');
  flushSync(() => root.render(<SystemSettings key={++openCount} dialog={dialog} initialPane={pane} />));
  const shell = dialog.firstElementChild;
  shell.setAttribute('autofocus', '');
  dialog.showModal();
  shell.focus({ preventScroll: true });
}
