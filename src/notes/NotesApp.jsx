import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft, Check, CircleCheck, Folder, FolderPlus, ImagePlus,
  PanelLeft, Pin, Search, Share, SquarePen, Table2, Trash2,
} from 'lucide-react';
import { notesConfig } from './notesConfig.js';
import './notes.css';

const storageKey = 'portfolio-notes-v1';
const initial = { notes: notesConfig, folders: [] };
const portfolioIds = new Set(notesConfig.map(note => note.id));
const protectedNotes = new Map(notesConfig.filter(note => note.isProtected).map(note => [note.id, note]));
const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' });
const formatBlocks = [['Heading', 'heading'], ['Paragraph', 'paragraph'], ['Bullet', 'bullet'], ['Code', 'code'], ['Link', 'link']];

function readLibrary() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.notes) && Array.isArray(saved?.folders)) {
      return {
        ...saved,
        notes: [...protectedNotes.values(), ...saved.notes.filter(note => !protectedNotes.has(note.id))],
      };
    }
  } catch { /* The default library remains available. */ }
  return initial;
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}

function IconButton({ icon: Icon, label, onClick, pressed, disabled }) {
  return <button type="button" className="notes-icon" title={label} aria-label={label}
    aria-pressed={pressed} disabled={disabled} onClick={onClick}><Icon size={17} aria-hidden="true" /></button>;
}

function NoteBlock({ block, editing, locked, update }) {
  const text = editing
    ? <textarea rows={Math.min(8, Math.max(1, Math.ceil((block.text?.length ?? 0) / 48)))}
      aria-label={`Edit ${block.type}`} placeholder="Write here" value={block.text ?? ''}
      onChange={event => update({ text: event.target.value })} />
    : block.text;
  switch (block.type) {
    case 'heading': return <h4>{text}</h4>;
    case 'bullet': return <ul><li>{text}</li></ul>;
    case 'code': return <p><code>{text}</code></p>;
    case 'check': return <div className="notes-check" data-checked={Boolean(block.checked)}>
      <button type="button" role="checkbox" aria-checked={Boolean(block.checked)} aria-label={block.text || 'Checklist item'}
        disabled={locked} onClick={() => update({ checked: !block.checked })}>{block.checked && <Check size={13} />}</button>
      <span>{text}</span>
    </div>;
    case 'link': return editing
      ? <div className="notes-link-fields">{text}<input aria-label="Link URL" placeholder="https://" value={block.url ?? ''}
        onChange={event => update({ url: event.target.value })} /></div>
      : <p>{safeLink(block.url) ? <a href={safeLink(block.url)} target="_blank" rel="noreferrer">{text || block.url}</a> : text}</p>;
    case 'image': return <figure><img src={block.src} alt={block.alt || ''} loading="lazy" /><figcaption>{text}</figcaption></figure>;
    case 'table': return <table aria-label="Note table"><tbody>{block.rows.map((row, y) => <tr key={y}>{row.map((cell, x) =>
      <td key={x}>{editing ? <input aria-label={`Row ${y + 1}, column ${x + 1}`} value={cell} onChange={event => {
        const value = event.target.value;
        update({ rows: block.rows.map((cells, ry) => cells.map((entry, cx) => ry === y && cx === x ? value : entry)) });
      }} /> : cell}</td>)}</tr>)}</tbody></table>;
    default: return <p>{text}</p>;
  }
}

function NotesApp() {
  const [library, setLibrary] = useState(readLibrary);
  const [folder, setFolder] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('bio');
  const [editing, setEditing] = useState(false);
  const [showFolders, setShowFolders] = useState(false);
  const [hideFolders, setHideFolders] = useState(false);
  const [mobileEditor, setMobileEditor] = useState(true);
  const [folderName, setFolderName] = useState(null);
  const [formatting, setFormatting] = useState(false);
  const [status, setStatus] = useState('');
  const [deleted, setDeleted] = useState(null);
  const attachment = useRef(null);
  const folders = [...new Set([...notesConfig.map(note => note.folder), 'Quick Notes', ...library.folders])];
  const search = query.trim().toLowerCase();
  const visible = library.notes.filter(note =>
    (!folder || note.folder === folder) &&
    [note.title, ...note.tags, ...note.contentBlocks.map(block => block.text)].join(' ').toLowerCase().includes(search));
  const note = visible.find(item => item.id === selected) ?? visible[0];
  const isProtected = protectedNotes.has(note?.id);
  const editable = editing && Boolean(note) && !isProtected;

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(library)); }
    catch { setStatus('Browser storage is full or unavailable. Your changes are available for this visit.'); }
  }, [library]);

  function updateNote(id, update) {
    if (protectedNotes.has(id)) return;
    setLibrary(previous => ({ ...previous, notes: previous.notes.map(item =>
      item.id === id ? { ...item, ...update(item), updatedAt: new Date().toISOString() } : item) }));
  }

  function chooseNote(id) {
    setSelected(id);
    setEditing(false);
    setMobileEditor(true);
    setFormatting(false);
  }

  function chooseFolder(name) {
    setFolder(name);
    setEditing(false);
    setMobileEditor(false);
    setShowFolders(false);
  }

  function newNote() {
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
    const entry = { id, folder: folder || 'Quick Notes', isPinned: false, title: 'Untitled Note',
      updatedAt: new Date().toISOString(), tags: [], contentBlocks: [{ type: 'paragraph', text: '' }] };
    setLibrary(previous => ({ ...previous, notes: [entry, ...previous.notes] }));
    setQuery('');
    chooseNote(id);
    setEditing(true);
  }

  function addFolder(event) {
    event.preventDefault();
    const name = folderName.trim();
    if (!name || folders.some(item => item.toLowerCase() === name.toLowerCase()) || name.toLowerCase() === 'all notes') return;
    setLibrary(previous => ({ ...previous, folders: [...previous.folders, name] }));
    setFolderName(null);
    chooseFolder(name);
  }

  function deleteNote() {
    if (!note || protectedNotes.has(note.id)) return;
    setDeleted(note);
    setLibrary(previous => ({ ...previous, notes: previous.notes.filter(item => item.id !== note.id) }));
    setEditing(false);
    setMobileEditor(false);
  }

  function addBlock(type, fields = {}) {
    updateNote(note.id, item => ({ contentBlocks: [...item.contentBlocks, { type, text: '', ...fields }] }));
    setSelected(note.id);
    setFormatting(false);
    setEditing(true);
  }

  function addAttachment(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 1024 * 1024) {
      setStatus('Choose a JPG, PNG, WebP, or GIF under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateNote(note.id, item => ({
      contentBlocks: [...item.contentBlocks, { type: 'image', src: reader.result, alt: file.name, text: '' }],
    }));
    reader.onerror = () => setStatus('The image could not be opened.');
    reader.readAsDataURL(file);
  }

  async function shareNote() {
    const text = [note.title, ...note.contentBlocks.map(block => [block.text, block.url].filter(Boolean).join(' '))].join('\n\n');
    try {
      if (navigator.share) await navigator.share({ title: note.title, text });
      else {
        await navigator.clipboard.writeText(text);
        setStatus('Note copied to clipboard.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setStatus('Sharing is unavailable in this browser.');
    }
  }

  function noteCard(item) {
    const snippet = item.contentBlocks.find(block => block.text)?.text;
    return <button key={item.id} type="button" className="notes-card"
      aria-current={item.id === note?.id ? 'true' : undefined} onClick={() => chooseNote(item.id)}>
      <strong>{item.title || 'Untitled Note'}</strong>
      <span>{item.updatedAt && <time dateTime={item.updatedAt}>{day.format(new Date(item.updatedAt))}</time>}{snippet || 'No additional text'}</span>
      {!folder && <small><Folder size={12} aria-hidden="true" />{item.folder}</small>}
    </button>;
  }

  const portfolio = notesConfig.map(entry => visible.find(item => item.id === entry.id)).filter(Boolean);
  const visitorNotes = visible.filter(item => !portfolioIds.has(item.id));
  const pinned = visitorNotes.filter(item => item.isPinned);
  const recent = visitorNotes.filter(item => !item.isPinned).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const today = day.format(new Date());
  const groups = [
    ['Today', recent.filter(item => item.updatedAt && day.format(new Date(item.updatedAt)) === today)],
    ['Earlier', recent.filter(item => !item.updatedAt || day.format(new Date(item.updatedAt)) !== today)],
  ];

  return <div className="notes-shell" data-show-folders={showFolders} data-hide-folders={hideFolders} data-editor={mobileEditor}>
    <aside className="notes-folders" aria-label="Note folders">
      <div className="notes-folder-scroll">
        <h3>On This Device</h3>
        {['', ...folders].map(name => <button key={name} type="button" aria-current={name === folder ? 'page' : undefined}
          onClick={() => chooseFolder(name)}><Folder size={15} aria-hidden="true" /><span>{name || 'All Notes'}</span>
          <small>{name ? library.notes.filter(item => item.folder === name).length : library.notes.length}</small></button>)}

      </div>
      {folderName === null ? <button className="notes-new-folder" type="button" onClick={() => setFolderName('')}>
        <FolderPlus size={16} aria-hidden="true" /> New Folder
      </button> : <form className="notes-folder-form" onSubmit={addFolder}>
        <input aria-label="Folder name" maxLength={40} value={folderName} onChange={event => setFolderName(event.target.value)} />
        <button type="submit">Add</button><button type="button" onClick={() => setFolderName(null)}>Cancel</button>
      </form>}
    </aside>

    <section className="notes-list" aria-label="Notes list">
      <header className="notes-toolbar">
        <IconButton icon={PanelLeft} label="Toggle folders" onClick={event => {
          const compact = event.currentTarget.closest('.notes-app-mount').clientWidth <= 780;
          if (compact) setShowFolders(!showFolders);
          else setHideFolders(!hideFolders);
        }} />
        <IconButton icon={SquarePen} label="New note" onClick={newNote} />
      </header>
      <label className="notes-search"><Search size={14} aria-hidden="true" /><input type="search" aria-label="Search notes"
        placeholder="Search" value={query} onChange={event => { setQuery(event.target.value); setEditing(false); }} /></label>
      <div className="notes-list-scroll">
        {deleted && <button type="button" className="notes-undo" onClick={() => {
          setLibrary(previous => ({ ...previous, notes: [...previous.notes, deleted] }));
          setSelected(deleted.id);
          setDeleted(null);
        }}>Undo delete</button>}
        {portfolio.length > 0 && <details open><summary><Pin size={13} aria-hidden="true" /> Portfolio Notes</summary>
          <div className="notes-cards">{portfolio.map(noteCard)}</div></details>}
        {pinned.length > 0 && <details open><summary><Pin size={13} aria-hidden="true" /> Pinned by You</summary>
          <div className="notes-cards">{pinned.map(noteCard)}</div></details>}
        {groups.map(([label, items]) => items.length > 0 && <details key={label} open><summary>{label}</summary>
          <div className="notes-cards">{items.map(noteCard)}</div></details>)}
        {!visible.length && <p className="notes-empty">{query ? 'No matching notes.' : 'No notes here yet.'}</p>}
      </div>
    </section>

    <section className="notes-editor" aria-label="Note editor">
      <header className="notes-toolbar">
        <button type="button" className="notes-icon notes-back" aria-label="Back to notes" onClick={() => setMobileEditor(false)}><ArrowLeft size={17} /></button>
        {editable && <>
          <button type="button" className="notes-icon" aria-label="Formatting" aria-expanded={formatting}
            onClick={() => setFormatting(!formatting)}>Aa</button>
          <IconButton icon={CircleCheck} label="Add checklist item" onClick={() => addBlock('check')} />
          <IconButton icon={Table2} label="Add table" onClick={() => addBlock('table', { rows: [['', ''], ['', '']] })} />
          <IconButton icon={ImagePlus} label="Attach image" onClick={() => attachment.current?.click()} />
          <input type="file" hidden ref={attachment} accept="image/jpeg,image/png,image/webp,image/gif" onChange={addAttachment} />
        </>}
        <IconButton icon={Share} label="Share note text" disabled={!note} onClick={shareNote} />
      </header>
      {editable && formatting && <div className="notes-format">{formatBlocks.map(([label, type]) =>
        <button type="button" key={type} onClick={() => addBlock(type)}>{label}</button>)}</div>}
      {status && <p className="notes-status" role="status">{status} <button type="button" onClick={() => setStatus('')}>Dismiss</button></p>}
      {note ? <div className="notes-document" key={note.id}>
        <div className="notes-date"><span className="tw:sr-only">Last edited: </span>{note.updatedAt ? <time dateTime={note.updatedAt}>{timestamp.format(new Date(note.updatedAt))}</time> : 'Portfolio note'}</div>
        {!isProtected && <div className="notes-document-actions">
          <button type="button" onClick={() => { setSelected(note.id); setEditing(!editing); setFormatting(false); }}>
            {editable ? 'Done' : 'Edit'}
          </button>
          {!portfolioIds.has(note.id) && <IconButton icon={Pin} label={note.isPinned ? 'Unpin note' : 'Pin note'} pressed={note.isPinned}
            onClick={() => updateNote(note.id, item => ({ isPinned: !item.isPinned }))} />}
          <IconButton icon={Trash2} label="Delete selected note" onClick={deleteNote} />
        </div>}
        {editable ? <input className="notes-title" aria-label="Note title" value={note.title}
          onChange={event => { const title = event.target.value; updateNote(note.id, () => ({ title })); }} /> : <h3>{note.title || 'Untitled Note'}</h3>}
        {note.contentBlocks.map((block, index) => <NoteBlock key={index} block={block} editing={editable} locked={isProtected}
          update={changes => updateNote(note.id, item => ({ contentBlocks: item.contentBlocks.map((part, position) =>
            position === index ? { ...part, ...changes } : part) }))} />)}
      </div> : <p className="notes-empty">Select or create a note.</p>}
    </section>
  </div>;
}

export function mountNotes(element) {
  createRoot(element).render(<NotesApp />);
}
