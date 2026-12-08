import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChevronLeft, ChevronRight, Crop, Filter, Heart, Image as ImageIcon,
  Images, Info, Minus, PanelLeft, Plus, Search,
} from 'lucide-react';
import { photosConfig } from './photosConfig';
import './photos.css';

const library = [['Library', Images], ['Favorites', Heart]];
const modes = ['Years', 'Months', 'All Photos'];
const hasDates = photosConfig.some(item => item.date && !Number.isNaN(Date.parse(item.date)));
const mediaFilters = [['Videos', 'video'], ['Screenshots', 'screenshot']]
  .filter(([, category]) => photosConfig.some(item => item.category === category));
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

function displayDate(date) {
  return date && !Number.isNaN(Date.parse(date)) ? dateFormat.format(new Date(date)) : 'Date unavailable';
}

function groupLabel(item, mode) {
  if (mode === 'Years') return item.date?.slice(0, 4) || 'Undated';
  if (mode === 'Months') {
    return item.date && !Number.isNaN(Date.parse(item.date))
      ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(item.date))
      : 'Undated';
  }
  return 'All Photos';
}

function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function useSaved(key, fallback) {
  const [value, setValue] = useState(() => readSaved(key, fallback));
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Session state still works. */ }
  }, [key, value]);
  return [value, setValue];
}

function Action({ icon: Icon, label, pressed, onClick, disabled }) {
  return <button type="button" className="photos-action" title={label} aria-label={label}
    aria-pressed={pressed} onClick={onClick} disabled={disabled}><Icon size={16} aria-hidden="true" /></button>;
}

function Inspector({ item }) {
  return <aside className="photos-inspector" aria-label="Photo information">
    <h4>{item.title}</h4>
    <p>{item.description}</p>
    <dl>
      <dt>Date</dt><dd>{displayDate(item.date)}</dd>
      <dt>Dimensions</dt><dd>{item.dimensions || 'Unavailable'}</dd>
      <dt>Camera / project</dt><dd>{item.exifOrTechStack || 'Unavailable'}</dd>
      <dt>Location</dt><dd>{item.location || 'Unavailable'}</dd>
    </dl>
    {item.location && <a href={`https://maps.apple.com/?q=${encodeURIComponent(item.location)}`}
      target="_blank" rel="noreferrer">View location in Maps</a>}
  </aside>;
}

function PhotosApp() {
  const [section, setSection] = useState('Library');
  const [sidesteps, setSidesteps] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [columns, setColumns] = useState(3);
  const [cropped, setCropped] = useState(true);
  const [mode, setMode] = useState('All Photos');
  const [filter, setFilter] = useState('All Items');
  const [query, setQuery] = useState('');
  const [info, setInfo] = useState(false);
  const [selected, setSelected] = useState(null);
  const [viewing, setViewing] = useState(false);
  const [favorites, setFavorites] = useSaved('portfolio-photo-favorites', photosConfig.filter(item => item.isFavorite).map(item => item.id));
  const [customAlbums, setAlbums] = useSaved('portfolio-photo-albums', []);
  const [newAlbum, setNewAlbum] = useState(null);
  const [albumPhotos, setAlbumPhotos] = useSaved('portfolio-photo-album-membership', {});
  const viewer = useRef(null);
  const albums = [...new Set([...photosConfig.map(item => item.album), ...customAlbums].filter(Boolean))];
  const marked = id => favorites.includes(id);
  const items = photosConfig.filter(item => {
    if (section === 'Favorites' && !marked(item.id)) return false;
    if (albums.includes(section) && item.album !== section && !albumPhotos[section]?.includes(item.id)) return false;
    if (filter !== 'All Items' && item.category !== filter) return false;
    return [item.title, item.location, item.description, ...(item.tags ?? [])].join(' ').toLowerCase().includes(query.trim().toLowerCase());
  });
  const item = items.find(photo => photo.id === selected) ?? items[0];
  const position = items.indexOf(item);
  const groups = new Map();
  for (const photo of items) {
    const label = groupLabel(photo, mode);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(photo);
  }

  function selectSection(name) {
    setSection(name);
    setFilter('All Items');
    setQuery('');
    setSelected(null);
    setViewing(false);
    setSidesteps(false);
  }
  function toggleFavorite(id) {
    setFavorites(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  }
  function openPhoto(photo) {
    setSelected(photo.id);
    setViewing(true);
  }
  function step(delta) {
    const next = items[position + delta];
    if (next) setSelected(next.id);
  }
  useEffect(() => { if (viewing) viewer.current?.focus(); }, [viewing]);

  function addAlbum(event) {
    event.preventDefault();
    const name = newAlbum.trim();
    if (!name || library.some(([label]) => label === name) || albums.includes(name)) return;
    setAlbums(previous => [...previous, name]);
    setNewAlbum(null);
    selectSection(name);
  }

  function navItem([label, Icon]) {
    return <button key={label} type="button" aria-current={label === section ? 'page' : undefined}
      onClick={() => selectSection(label)}><Icon size={15} aria-hidden="true" />{label}</button>;
  }

  return <div className="photos-shell" data-sidebar={sidebar} data-mobile-sidebar={sidesteps}>
    <aside className="photos-sidebar" aria-label="Library navigation">
      <h3>Library</h3>
      <nav aria-label="Library">{library.map(navItem)}</nav>
      <details open>
        <summary>Albums</summary>
        <Action icon={Plus} label="Add album" onClick={() => setNewAlbum('')} />
        {newAlbum !== null && <form onSubmit={addAlbum}>
          <input aria-label="Album name" value={newAlbum} maxLength={40} onChange={event => setNewAlbum(event.target.value)} />
          <button type="submit">Add</button>
          <button type="button" onClick={() => setNewAlbum(null)}>Cancel</button>
        </form>}
        <nav>{albums.map(label => navItem([label, ImageIcon]))}</nav>
      </details>
    </aside>
    <section className="photos-main" aria-label={section}>
      <header className="photos-toolbar">
        <Action icon={PanelLeft} label="Toggle sidebar" pressed={sidebar} onClick={() => {
          setSidesteps(!sidesteps);
          setSidebar(!sidebar);
        }} />
        {!viewing && <>
          <div className="photos-zoom">
            <Minus size={13} /><input aria-label="Thumbnail zoom" type="range" min="3" max="8" value={11 - columns}
              onChange={event => setColumns(11 - Number(event.target.value))} /><Plus size={13} />
          </div>
          <Action icon={Crop} label="Square thumbnails" pressed={cropped} onClick={() => setCropped(!cropped)} />
          {hasDates && <div className="photos-segments" role="group" aria-label="Timeline">
            {modes.map(label => <button type="button" key={label} aria-pressed={mode === label}
              onClick={() => setMode(label)}>{label}</button>)}
          </div>}
          {mediaFilters.length > 0 && <label className="photos-filter"><Filter size={15} /><select aria-label="Filter photos" value={filter}
            onChange={event => setFilter(event.target.value)}><option>All Items</option>
            {mediaFilters.map(([label, category]) => <option key={category} value={category}>{label}</option>)}
          </select></label>}
          <label className="photos-search"><Search size={15} /><input type="search" placeholder="Search"
            aria-label="Search photos" value={query} onChange={event => setQuery(event.target.value)} /></label>
        </>}
        {viewing && <button type="button" className="photos-back" onClick={() => setViewing(false)}>Back to {section}</button>}
        <Action icon={Info} label="Photo information" pressed={info} onClick={() => setInfo(!info)} />
      </header>
      {item && viewing ? <div className="photos-detail" tabIndex={-1} ref={viewer} onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1); }
        if (event.key === 'Escape') {
          event.stopPropagation();
          setViewing(false);
        }
      }}>
        <div className="photos-stage tw:items-center">
          <Action icon={ChevronLeft} label="Previous photo" disabled={position === 0} onClick={() => step(-1)} />
          {item.videoUrl ? <video src={item.videoUrl} poster={item.imageUrl} controls /> : <img src={item.imageUrl} alt={item.description} />}
          <Action icon={ChevronRight} label="Next photo" disabled={position === items.length - 1} onClick={() => step(1)} />
        </div>
        <div className="photos-detail-caption">
          <strong>{item.title}</strong>
          <Action icon={Heart} label="Favorite" pressed={marked(item.id)} onClick={() => toggleFavorite(item.id)} />
          {customAlbums.length > 0 && <select aria-label="Add this photo to an album" value="" onChange={event => {
            const name = event.target.value;
            if (name) setAlbumPhotos(previous => Object.fromEntries([...Object.entries(previous),
              [name, [...new Set([...(previous[name] ?? []), item.id])]]]));
          }}><option value="">Add to album</option>{customAlbums.map(name => <option key={name}>{name}</option>)}</select>}
        </div>
        <div className="photos-filmstrip" aria-label="Filmstrip">
          {items.map(photo => <button key={photo.id} type="button" aria-label={photo.title}
            aria-current={item.id === photo.id ? 'true' : undefined} onClick={() => setSelected(photo.id)}>
            <img src={photo.imageUrl} alt="" loading="lazy" />
          </button>)}
        </div>
      </div> : <div className="photos-grid-scroll">
        <div className="photos-library-heading"><h3>{section}</h3><span>{items.length} {items.length === 1 ? 'item' : 'items'}</span></div>
        {items.length === 0 && <p className="photos-empty">No items in this view.</p>}
        {[...groups].map(([label, group]) => <section key={label}>
          {label !== 'All Photos' && <h4>{label}</h4>}
          <div className="photos-tiles" data-cropped={cropped} style={{ '--columns': columns }}>
            {group.map(photo => <div className="photos-tile" key={photo.id}>
              <button type="button" className="photos-tile-image" aria-label={photo.title}
                aria-pressed={selected === photo.id} onClick={event => {
                  if (event.nativeEvent.pointerType === 'touch') openPhoto(photo);
                  else setSelected(photo.id);
                }}
                onDoubleClick={() => openPhoto(photo)} onKeyDown={event => {
                  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); openPhoto(photo); }
                }}>
                <img src={photo.imageUrl} alt={photo.description} loading="lazy" style={photo.aspectRatio ? { aspectRatio: photo.aspectRatio } : undefined} />
                {photo.duration && <span>{photo.duration}</span>}
              </button>
              <div className="photos-tile-controls"><Action icon={Heart} label={`Favorite ${photo.title}`} pressed={marked(photo.id)} onClick={() => toggleFavorite(photo.id)} />
                <Action icon={ImageIcon} label={`Open ${photo.title}`} onClick={() => openPhoto(photo)} /></div>
            </div>)}
          </div>
        </section>)}
      </div>}
      {info && item && <Inspector item={item} />}
    </section>
  </div>;
}

export function mountPhotos(container) {
  createRoot(container).render(<PhotosApp />);
}
