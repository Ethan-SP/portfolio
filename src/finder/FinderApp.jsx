import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import {
  AppWindow, ArrowUpDown, ChevronLeft, ChevronRight, Columns3,
  Ellipsis, Eye, FileCode2, FileText, Grid2X2, Image as ImageIcon,
  List, Search, Share, X,
} from 'lucide-react';
import { finderConfig, finderTags } from './finderConfig.js';
import './finder.css';

const entries = new Map();
function indexTree(node, parent) {
  entries.set(node.id, { ...node, parent });
  node.children?.forEach(child => indexTree(child, node.id));
}
indexTree(finderConfig);
const views = [['icons', 'Icon view', Grid2X2], ['list', 'List view', List], ['columns', 'Column view', Columns3]];
const fields = [['name', 'Name'], ['updatedAt', 'Date Modified'], ['bytes', 'Size'], ['kind', 'Kind']];
const kind = { folder: 'Folder', app: 'Application', pdf: 'PDF Document', text: 'Text Document', code: 'Source File', image: 'Image' };
const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const tagColors = new Map(finderTags);
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function displayDate(node) {
  return Number.isFinite(Date.parse(node.updatedAt)) ? date.format(new Date(node.updatedAt)) : '—';
}
function displaySize(node) {
  if (!Number.isFinite(node.bytes)) return '—';
  return node.bytes >= 1e6 ? `${(node.bytes / 1e6).toFixed(1)} MB`
    : node.bytes >= 1e3 ? `${(node.bytes / 1e3).toFixed(1)} KB` : `${node.bytes} B`;
}
function webUrl(value, localOnly = false) {
  if (!value) return undefined;
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol) || (localOnly && url.origin !== window.location.origin)) return undefined;
    return url.href;
  } catch { return undefined; }
}
function pathTo(id) {
  const result = [];
  for (let node = entries.get(id); node; node = entries.get(node.parent)) result.unshift(node);
  return result;
}

function FinderIcon({ node, size = 19 }) {
  const Icon = { app: AppWindow, pdf: FileText, text: FileText, code: FileCode2, image: ImageIcon }[node.kind] ?? FileText;
  if (node.kind !== 'folder') return <Icon size={size} className={`finder-file-icon finder-kind-${node.kind}`} aria-hidden="true" />;
  return <svg width={size} height={size} viewBox="0 0 24 24" className="finder-folder-icon" aria-hidden="true">
    <path fill="#2997e5" d="M2 6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/>
    <rect x="2" y="8" width="20" height="12" rx="2" fill="#5ac8fa"/>
    <path d="M4 9h16" stroke="#a8e7ff" strokeWidth=".8" strokeLinecap="round"/>
  </svg>;
}
function Tool({ icon: Icon, label, ...props }) {
  return <button className="finder-tool" type="button" title={label} aria-label={label} {...props}><Icon size={16} aria-hidden="true" /></button>;
}
function Preview({ node, full = false }) {
  const src = webUrl(node.src, true);
  const image = webUrl(node.image || (node.kind === 'image' ? node.src : ''), true);
  return <div className="finder-preview-content">
    {image ? <img src={image} alt={node.alt ?? ''} loading="lazy" /> : <FinderIcon node={node} size={56} />}
    <h3>{node.name}</h3>
    <p>{kind[node.kind] ?? 'File'}{node.year && ` · ${node.year}`}{node.dimensions && ` · ${node.dimensions}`}
      {Number.isFinite(node.bytes) && ` · ${displaySize(node)}`}</p>
    {node.description && <p>{node.description}</p>}
    {node.tags?.length > 0 && <div className="finder-pills">{node.tags.map(tag =>
      <span key={tag}><i style={{ background: tagColors.get(tag) }} />{tag}</span>)}</div>}
    {node.stack?.length > 0 && <div className="finder-pills">{node.stack.map(label => <span key={label}>{label}</span>)}</div>}
    {full && node.text && <pre>{node.text}</pre>}
    {full && node.children?.length > 0 && <ul>{node.children.map(child => <li key={child.id}>{child.name}</li>)}</ul>}
    {full && node.kind === 'pdf' && (src ? <iframe src={src} title={`Preview of ${node.name}`} /> : <p>No PDF has been attached.</p>)}
    {full && <div className="finder-preview-links">
      {src && <a href={src} download={node.name}>Download</a>}
      {node.links?.map(link => {
        const href = webUrl(link.url);
        return href && <a key={href} href={href} target="_blank" rel="noreferrer">{link.label}</a>;
      })}
    </div>}
  </div>;
}

function FinderApp({ host }) {
  const [history, setHistory] = useState({ items: [finderConfig.id], position: 0 });
  const [view, setView] = useState('list');
  const [selectedId, setSelectedId] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(new Set());
  const [sorting, setSorting] = useState({ field: 'name', direction: 1 });
  const [showSearch, setShowSearch] = useState(false);
  const [menu, setMenu] = useState('');
  const [feedback, setFeedback] = useState('');
  const quickLook = useRef(null);
  const searchInput = useRef(null);
  const fileFocus = useRef(null);
  const location = history.items[history.position];
  const folder = entries.get(location);
  const title = folder.name;
  const trail = pathTo(location);
  const selected = entries.get(selectedId);
  const preview = entries.get(previewId);
  const term = query.trim().toLowerCase();

  function clearNavigation() {
    setSelectedId(null);
    setQuery('');
    setExpanded(new Set());
    setMenu('');
    setFeedback('');
  }

  function navigate(id) {
    if (id === location || entries.get(id)?.kind !== 'folder') return;
    setHistory(previous => ({
      items: [...previous.items.slice(0, previous.position + 1), id],
      position: previous.position + 1,
    }));
    clearNavigation();
  }
  function moveHistory(delta) {
    setHistory(previous => ({ ...previous, position: previous.position + delta }));
    clearNavigation();
  }

  useEffect(() => {
    function showProject(event) {
      const target = entries.get(event.detail);
      if (!target) return;
      setHistory(previous => {
        if (previous.items[previous.position] === target.parent) return previous;
        const items = [...previous.items.slice(0, previous.position + 1), target.parent];
        return { items, position: items.length - 1 };
      });
      clearNavigation();
      fileFocus.current = null;
      setSelectedId(target.id);
      setPreviewId(target.id);
    }
    host.addEventListener('finder-preview', showProject);
    return () => host.removeEventListener('finder-preview', showProject);
  }, [host]);

  useEffect(() => {
    const dialog = quickLook.current;
    if (previewId && !dialog.open) dialog.showModal();
    if (!previewId && dialog.open) dialog.close();
  }, [previewId]);
  useEffect(() => {
    if (showSearch) searchInput.current?.focus();
  }, [showSearch]);

  function sort(nodes) {
    return [...nodes].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      const compare = sorting.field === 'bytes' ? (a.bytes ?? -1) - (b.bytes ?? -1)
        : collator.compare(a[sorting.field] ?? '', b[sorting.field] ?? '');
      return sorting.direction * compare || collator.compare(a.name, b.name);
    });
  }
  function children(node) {
    return sort((node?.children ?? []).map(child => entries.get(child.id)));
  }
  function matches(node) {
    return [node.name, node.description, ...node.tags ?? [], ...node.stack ?? []]
      .join(' ').toLowerCase().includes(term) ||
      node.children?.some(child => matches(entries.get(child.id)));
  }
  const items = children(folder).filter(matches);
  const activeSelection = selected && (items.some(node => node.id === selected.id) ||
    (view === 'list' && pathTo(selected.id).some(node => items.some(item => item.id === node.id)))) ? selected : null;

  function openNode(node) {
    if (node.kind === 'folder') navigate(node.id);
    else setPreviewId(node.id);
  }

  function select(node, event) {
    const target = event.currentTarget;
    setSelectedId(node.id);
    fileFocus.current = target;
  }

  function keyFile(event, node) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    setSelectedId(node.id);
    fileFocus.current = event.currentTarget;
    if (event.key === ' ') setPreviewId(node.id);
    else openNode(node);
  }

  function sortBy(field) {
    setSorting(previous => ({ field, direction: previous.field === field ? -previous.direction : 1 }));
    setMenu('');
  }

  async function share() {
    const node = activeSelection;
    if (!node) return;
    const text = [node.name, node.description, webUrl(node.links?.[0]?.url)].filter(Boolean).join('\n');
    try {
      if (navigator.share) await navigator.share({ title: node.name, text });
      else {
        await navigator.clipboard.writeText(text);
        setFeedback('File details copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setFeedback('Sharing is unavailable in this browser.');
    }
  }

  function fileButton(node, { iconSize = 19, column = false } = {}) {
    return <button type="button" className="finder-file" aria-pressed={selectedId === node.id}
      onClick={event => {
        select(node, event);
        if (event.nativeEvent.pointerType === 'touch' || (column && node.kind === 'folder')) openNode(node);
      }} onDoubleClick={() => openNode(node)} onKeyDown={event => keyFile(event, node)}>
      <FinderIcon node={node} size={iconSize} /><span>{node.name}</span>
      {column && node.kind === 'folder' && <ChevronRight size={14} aria-hidden="true" />}
    </button>;
  }

  function listRow(node, depth = 0) {
    const isOpen = expanded.has(node.id);
    return <React.Fragment key={node.id}>
      <tr aria-selected={selectedId === node.id}>
        <td><div className="finder-name-cell" style={{ '--depth': Math.min(depth, 6) }}>
          {node.kind === 'folder' ? <Tool icon={ChevronRight} label={`${isOpen ? 'Collapse' : 'Expand'} ${node.name}`}
            aria-expanded={isOpen} onClick={() => setExpanded(previous => {
              const next = new Set(previous);
              if (next.has(node.id)) next.delete(node.id);
              else next.add(node.id);
              return next;
            })} /> : <span className="finder-disclosure-space tw:block" />}
          {fileButton(node)}
        </div></td>
        <td>{displayDate(node)}</td><td>{displaySize(node)}</td><td>{kind[node.kind] ?? 'File'}</td>
      </tr>
      {isOpen && children(node).filter(matches).map(child => listRow(child, depth + 1))}
    </React.Fragment>;
  }

  return <div className="finder-shell">
    <section className="finder-main" aria-label="Finder workspace">
      <header className="finder-toolbar">
        <div className="finder-tool-group">
          <Tool icon={ChevronLeft} label="Back" disabled={!history.position} onClick={() => moveHistory(-1)} />
          <Tool icon={ChevronRight} label="Forward" disabled={history.position === history.items.length - 1} onClick={() => moveHistory(1)} />
        </div>
        <strong>{title}</strong>
        <div className="finder-tool-group" role="group" aria-label="Finder views">{views.map(([id, label, Icon]) =>
          <Tool key={id} icon={Icon} label={label} aria-pressed={view === id} onClick={() => setView(id)} />)}</div>
        <div className="finder-toolbar-actions">
          <Tool icon={ArrowUpDown} label="Sort files" aria-expanded={menu === 'sort'} onClick={() => setMenu(menu === 'sort' ? '' : 'sort')} />
          <Tool icon={Share} label="Share file" onClick={share} disabled={!activeSelection} />
          <Tool icon={Ellipsis} label="More actions" aria-expanded={menu === 'more'} onClick={() => setMenu(menu === 'more' ? '' : 'more')} />
          <Tool icon={Search} label="Search files" aria-expanded={showSearch} onClick={() => {
            if (showSearch) setQuery('');
            setShowSearch(!showSearch);
          }} />
        </div>
      </header>
      {showSearch && <label className="finder-search"><Search size={15} aria-hidden="true" /><input ref={searchInput}
        type="search" aria-label="Search this location" value={query} placeholder="Search"
        onChange={event => { setQuery(event.target.value); setSelectedId(null); }} /></label>}
      {menu && <div className="finder-actions">
        {menu === 'sort' ? fields.map(([field, label]) => <button key={field} type="button"
          aria-pressed={sorting.field === field} onClick={() => sortBy(field)}>{label}{sorting.field === field && (sorting.direction === 1 ? ' ↑' : ' ↓')}</button>)
          : <><button type="button" disabled={!activeSelection} onClick={() => { setPreviewId(activeSelection.id); setMenu(''); }}>Quick Look</button>
            <button type="button" disabled={!folder?.parent} onClick={() => navigate(folder.parent)}>Enclosing folder</button></>}
      </div>}
      {feedback && <p className="finder-feedback" role="status">{feedback}</p>}
      <div className="finder-content" data-view={view}>
        {view === 'columns' ? <div className="finder-columns">
          {trail.slice(-3, -1).map((ancestor, index, parents) => {
            const next = parents[index + 1] ?? folder;
            return <div className="finder-column finder-ancestor" key={ancestor.id}>{children(ancestor).map(node =>
              <button type="button" key={node.id} className="finder-file" aria-pressed={node.id === next?.id}
                onClick={() => node.kind === 'folder' ? navigate(node.id) : setPreviewId(node.id)}>
                <FinderIcon node={node} /><span>{node.name}</span><ChevronRight size={14} aria-hidden="true" />
              </button>)}</div>;
          })}
          <div className="finder-column" aria-label={title}>{items.length ? items.map(node => <div key={node.id}>{fileButton(node, { column: true })}</div>)
            : <p className="finder-empty">{term ? 'No matching files.' : folder?.empty ?? 'No items.'}</p>}</div>
          {activeSelection && <aside className="finder-inspector" aria-label="Preview inspector">
            <Preview node={activeSelection} />
            <button type="button" onClick={() => setPreviewId(activeSelection.id)}>Quick Look</button>
          </aside>}
        </div> : !items.length ? <p className="finder-empty">{term ? 'No matching files.' : folder?.empty ?? 'No items.'}</p>
          : view === 'icons' ? <div className="finder-grid">{items.map(node => <div key={node.id}>{fileButton(node, { iconSize: 54 })}</div>)}</div>
          : <table className="finder-table"><thead><tr>{fields.map(([field, label]) => <th key={field} scope="col"
            aria-sort={sorting.field === field ? sorting.direction === 1 ? 'ascending' : 'descending' : 'none'}>
            <button type="button" onClick={() => sortBy(field)}>{label}{sorting.field === field ? (sorting.direction === 1 ? ' ↑' : ' ↓') : ''}</button>
          </th>)}</tr></thead><tbody>{items.map(node => listRow(node))}</tbody></table>}
      </div>
      <footer className="finder-footer">
        <nav aria-label="Finder path">{trail.length ? trail.map(node => <button key={node.id} type="button"
          aria-current={node.id === location ? 'location' : undefined} onClick={() => navigate(node.id)}>{node.name}<ChevronRight size={12} aria-hidden="true" /></button>) : title}</nav>
        <span role="status">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
      </footer>
    </section>
    <dialog className="finder-quick-look" ref={quickLook} aria-label="Quick Look" onClose={() => {
      setPreviewId(null);
      fileFocus.current?.focus({ preventScroll: true });
    }} onKeyDown={event => {
      if (event.key === ' ' && event.target === quickLook.current) {
        event.preventDefault();
        quickLook.current.close();
      }
    }}>
      <header><Eye size={16} aria-hidden="true" /><strong>Quick Look</strong>
        <Tool icon={X} label="Close Quick Look" onClick={() => quickLook.current.close()} /></header>
      {preview && <Preview node={preview} full />}
    </dialog>
  </div>;
}

export function mountFinder(host) {
  const root = createRoot(host);
  flushSync(() => root.render(<FinderApp host={host} />));
}
