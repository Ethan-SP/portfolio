import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, BookUser, Globe, Mail, MapPin, MessageCircle, PanelLeft, Plus, Search, Share, Star, UserRound, Users } from 'lucide-react';
import { contactsConfig } from './contactsConfig.js';
import './contacts.css';

const storageKey = 'portfolio-contacts-v1';
const empty = { contacts: [], lists: [], notes: {} };
const nameOf = card => [card.firstName, card.lastName].filter(Boolean).join(' ');
const vcardText = value => String(value ?? '').replaceAll('\\', '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');

function readLocal() {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? empty; }
  catch { return empty; }
}
function httpUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}
function Avatar({ card, large = false }) {
  return <span className={`contact-avatar${large ? ' contact-avatar-large' : ''}`} aria-hidden="true">
    {card.avatarUrl ? <img src={card.avatarUrl} alt="" /> : card.initials || [card.firstName, card.lastName].map(part => part?.[0]).join('')}
  </span>;
}

function ContactsApp() {
  const [local, setLocal] = useState(readLocal);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState('ethan');
  const [query, setQuery] = useState('');
  const [step, setStep] = useState('card');
  const [sidebar, setSidebar] = useState(null);
  const [create, setCreate] = useState('');
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const myCard = contactsConfig.find(card => card.isMyCard);
  const cards = [...contactsConfig, ...local.contacts];
  const lists = [...new Set([...cards.map(card => card.group).filter(Boolean), ...local.lists])];
  const term = query.trim().toLowerCase();
  const matches = cards.filter(card => (filter === 'all' || (filter === 'my' ? card.isMyCard : card.group === filter)) &&
    [nameOf(card), card.company, card.role, ...(card.skills ?? [])].join(' ').toLowerCase().includes(term));
  matches.sort((a, b) => Number(Boolean(b.isMyCard)) - Number(Boolean(a.isMyCard)) ||
    a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
  const card = matches.find(item => item.id === selected) ?? matches[0];
  const note = card ? local.notes[card.id] ?? card.note : '';
  const email = card?.emails[0];
  const links = card?.socials.filter(link => httpUrl(link.url)) ?? [];

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(local)); }
    catch { setNotice('Changes could not be saved in this browser.'); }
  }, [local]);

  function pickList(value) {
    setFilter(value);
    setQuery('');
    setEditing(false);
    setNotice('');
    setStep(value === 'my' ? 'card' : 'list');
    setSidebar(null);
  }

  function createEntry(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = key => String(form.get(key) ?? '').trim();
    if (create === 'list') {
      const name = value('name');
      if (!name || ['all', 'my', ...lists].some(item => item.toLowerCase() === name.toLowerCase())) {
        setNotice('Enter a new list name.');
        return;
      }
      setLocal(previous => ({ ...previous, lists: [...previous.lists, name] }));
      pickList(name);
    } else {
      const firstName = value('firstName');
      const lastName = value('lastName');
      if (!firstName && !lastName) { setNotice('Enter a contact name.'); return; }
      const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
      const entry = { id, firstName, lastName, group: value('group'), role: value('role'), company: value('company'),
        emails: value('email') ? [value('email')] : [], phones: value('phone') ? [value('phone')] : [],
        socials: [], location: '', note: '' };
      setLocal(previous => ({ ...previous, contacts: [...previous.contacts, entry] }));
      pickList('all');
      setSelected(id);
      setStep('card');
    }
    setCreate('');
  }

  async function copyEmail(value) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Email copied.');
    } catch {
      window.location.href = `mailto:${encodeURIComponent(value)}`;
    }
  }

  function downloadCard() {
    const rows = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vcardText(nameOf(card))}`,
      `N:${vcardText(card.lastName)};${vcardText(card.firstName)};;;`,
      ...(card.role ? [`TITLE:${vcardText(card.role)}`] : []),
      ...(card.company ? [`ORG:${vcardText(card.company)}`] : []),
      ...card.emails.map(value => `EMAIL:${vcardText(value)}`),
      ...card.phones.map(value => `TEL:${vcardText(value)}`),
      ...links.map(link => `URL:${vcardText(httpUrl(link.url))}`),
      ...(note ? [`NOTE:${vcardText(note)}`] : []), 'END:VCARD', ''];
    const url = URL.createObjectURL(new Blob([rows.join('\r\n')], { type: 'text/vcard;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${nameOf(card).replace(/[^\p{L}\p{N}-]+/gu, '-').toLowerCase()}.vcf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toggleSidebar(event) {
    const wide = event.currentTarget.closest('.contacts-app-mount').clientWidth >= 710;
    setSidebar(previous => previous === null ? !wide : !previous);
  }

  function listEntry(id, title, Icon, count) {
    return <button key={id} type="button" aria-current={filter === id ? 'page' : undefined} onClick={() => pickList(id)}>
      <Icon size={15} aria-hidden="true" /><span>{title}</span>{count !== undefined && <small>{count}</small>}
    </button>;
  }

  let letter = '';
  return <div className="contacts-shell" data-step={step} data-sidebar={sidebar ?? 'auto'}>
    <aside className="contacts-sidebar" aria-label="Contact lists">
      <div className="contacts-location-list">
        <h3>On This Device</h3>
        {listEntry('all', 'All Contacts', BookUser, cards.length)}
        {myCard && listEntry('my', 'My Card', UserRound)}
        {lists.map(name => listEntry(name, name, Users, cards.filter(entry => entry.group === name).length))}
      </div>
      <button type="button" onClick={() => { setCreate('list'); setNotice(''); }}><Plus size={16} aria-hidden="true" /> New List</button>
    </aside>
    <section className="contacts-directory" aria-label="Contact directory">
      <header className="contacts-toolbar">
        <button type="button" className="contacts-tool" aria-label="Toggle contact lists" onClick={toggleSidebar}><PanelLeft size={17} /></button>
        <label className="contacts-search"><Search size={14} aria-hidden="true" /><input type="search" aria-label="Search contacts"
          placeholder="Search" value={query} onChange={event => { setQuery(event.target.value); setEditing(false); }} /></label>
        <button type="button" className="contacts-tool" aria-label="New contact" onClick={() => { setCreate('contact'); setNotice(''); }}><Plus size={17} /></button>
      </header>
      <div className="contacts-rows">
        {matches.map(entry => {
          const group = entry.isMyCard ? 'My Card' : (entry.lastName || entry.firstName).charAt(0).toUpperCase();
          const divider = group !== letter;
          letter = group;
          return <React.Fragment key={entry.id}>
            {divider && <h3>{group}</h3>}
            <button type="button" className="contacts-row" aria-pressed={entry.id === card?.id}
              onClick={() => { setSelected(entry.id); setStep('card'); setEditing(false); setNotice(''); }}>
              <Avatar card={entry} /><span>{entry.firstName} <strong>{entry.lastName}</strong></span>
              {entry.isMyCard && <Star size={12} aria-hidden="true" />}
            </button>
          </React.Fragment>;
        })}
        {!matches.length && <p className="contacts-empty">{term ? 'No matching contacts.' : 'No contacts in this list.'}</p>}
      </div>
    </section>

    <section className="contacts-card" aria-label="Contact card">
      <header className="contacts-toolbar">
        <button type="button" className="contacts-tool contacts-back" aria-label="Back to contacts" onClick={() => {
          setStep('list'); setEditing(false);
        }}><ArrowLeft size={17} /></button>
        <div className="tw:flex-1" />
        {card && <>
          <button className="contacts-tool" type="button" title="Download vCard" aria-label="Download vCard" onClick={downloadCard}><Share size={17} /></button>
          <button className="contacts-edit" type="button" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</button>
        </>}
      </header>
      {notice && !create && <p className="contacts-feedback" role="status">{notice}</p>}
      {card ? <div className="contacts-card-scroll" key={card.id}>
        <div className="contacts-profile">
          <Avatar card={card} large />
          <h3>{nameOf(card)}</h3>
          {[card.role, card.company].filter(Boolean).map(value => <p key={value}>{value}</p>)}
        </div>
        {(email || links.length > 0) && <div className="contacts-quick" aria-label="Quick actions">
          {email && <>
            <a href={`mailto:${encodeURIComponent(email)}`}><MessageCircle size={17} aria-hidden="true" /> message</a>
            <button type="button" onClick={() => copyEmail(email)}><Mail size={17} aria-hidden="true" /> mail</button>
          </>}
          {links.map(link => <a key={link.label} href={httpUrl(link.url)} target="_blank" rel="noreferrer"><Globe size={17} aria-hidden="true" />{link.label}</a>)}
        </div>}
        {(card.emails.length > 0 || card.phones.length > 0) && <dl className="contacts-fields">
          {card.emails.map(value => <div key={value}><dt>email</dt><dd><button type="button" onClick={() => copyEmail(value)}>{value}</button></dd></div>)}
          {card.phones.map(value => <div key={value}><dt>phone</dt><dd><a href={`tel:${value.replace(/[^\d+]/g, '')}`}>{value}</a></dd></div>)}
        </dl>}
        {links.length > 0 && <dl className="contacts-fields">{links.map(link => <div key={link.label}><dt>{link.label}</dt>
          <dd><a href={httpUrl(link.url)} target="_blank" rel="noreferrer">{new URL(link.url).hostname}{new URL(link.url).pathname.replace(/\/$/, '')}</a></dd></div>)}</dl>}
        {(card.location || card.availability) && <dl className="contacts-fields">
          {card.location && <div><dt>location</dt><dd><a href={`https://maps.apple.com/?q=${encodeURIComponent(card.location)}`} target="_blank" rel="noreferrer">
            <MapPin size={14} aria-hidden="true" /> {card.location}</a></dd></div>}
          {card.availability && <div><dt>availability</dt><dd>{card.availability}</dd></div>}
        </dl>}
        {(note || editing) && <div className="contacts-note">
          <label htmlFor={editing ? 'contacts-note-input' : undefined}>Note</label>
          {editing ? <textarea id="contacts-note-input" value={note} maxLength={2000} rows={4} onChange={event => {
            const value = event.target.value;
            setLocal(previous => ({ ...previous, notes: { ...previous.notes, [card.id]: value } }));
          }} /> : <p>{note}</p>}
        </div>}
      </div> : <p className="contacts-empty">Select a contact to view their card.</p>}
    </section>

    {create && <div className="contacts-create">
      <form aria-label={create === 'list' ? 'New list' : 'New contact'} onSubmit={createEntry}>
        <h3>{create === 'list' ? 'New List' : 'New Contact'}</h3>
        {create === 'list' ? <label>Name<input name="name" required maxLength={45} autoFocus /></label> : <>
          <label>First name<input name="firstName" maxLength={60} autoFocus /></label>
          <label>Last name<input name="lastName" maxLength={60} /></label>
          <label>Email<input name="email" type="email" maxLength={120} /></label>
          <label>Phone<input name="phone" type="tel" maxLength={40} /></label>
          <label>Role<input name="role" maxLength={100} /></label>
          <label>Company<input name="company" maxLength={100} /></label>
          <label>List<select name="group" defaultValue={lists.includes(filter) ? filter : ''}>
            <option value="">None</option>{lists.map(name => <option key={name}>{name}</option>)}
          </select></label>
        </>}
        {notice && <p role="status">{notice}</p>}
        <div><button type="button" onClick={() => { setCreate(''); setNotice(''); }}>Cancel</button><button type="submit">Add</button></div>
      </form>
    </div>}
  </div>;
}

export function mountContacts(element) {
  createRoot(element).render(<ContactsApp />);
}
