function renderLocations(container, locations, onSelect) {
  const buttons = locations.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (!index) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => {
      for (const item of buttons) item.removeAttribute('aria-current');
      button.setAttribute('aria-current', 'true');
      onSelect(index);
    });
    container.append(button);
    return button;
  });
}

function initializeFinder(projects) {
  const list = document.querySelector('#project-list');
  const folders = [...new Set(projects.map(project => project.type))];
  const rows = [...list.children];
  const search = document.querySelector('#finder-search');
  const title = document.querySelector('#finder-location');
  let folder;

  function update() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    projects.forEach((project, index) => {
      const matches = (!folder || project.type === folder) &&
        `${project.title} ${project.type} ${project.year}`.toLowerCase().includes(query);
      rows[index].hidden = !matches;
      if (matches) count++;
    });
    document.querySelector('#finder-empty').hidden = count !== 0;
    document.querySelector('#finder-status').textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
  }

  renderLocations(document.querySelector('#finder-folders'), ['Projects', ...folders], index => {
    folder = folders[index - 1];
    title.textContent = folder || 'Projects';
    update();
  });
  search.addEventListener('input', update);
  const views = [...document.querySelectorAll('[data-finder-view]')];
  for (const button of views) {
    button.addEventListener('click', () => {
      list.classList.toggle('finder-icon-view', button.dataset.finderView === 'icons');
      for (const control of views) control.setAttribute('aria-pressed', String(control === button));
    });
  }
  update();
}

function initializePhotos(photos) {
  const grid = document.querySelector('#photo-window-grid');
  const dialog = document.querySelector('.photo-viewer');
  const image = dialog.querySelector('#photo-viewer-image');
  const prev = dialog.querySelector('#photo-prev');
  const next = dialog.querySelector('#photo-next');
  const count = document.querySelector('#photo-library-count');
  const albums = [...new Set(photos.map(photo => photo.place))];
  let visible = photos;
  let index = 0;

  function displayPhoto() {
    const photo = visible[index];
    if (!photo) return;
    image.src = photo.image;
    image.alt = photo.alt;
    dialog.querySelector('#photo-viewer-title').textContent = photo.title;
    dialog.querySelector('#photo-viewer-place').textContent = photo.place;
    dialog.querySelector('#photo-viewer-position').textContent = `${index + 1} / ${visible.length}`;
    prev.disabled = index === 0;
    next.disabled = index === visible.length - 1;
  }

  function step(delta) {
    index = Math.max(0, Math.min(visible.length - 1, index + delta));
    displayPhoto();
  }

  function render() {
    count.textContent = `${visible.length} ${visible.length === 1 ? 'photo' : 'photos'}`;
    grid.replaceChildren(...visible.map((photo, photoIndex) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'desktop-photo-card';
      card.setAttribute('aria-label', `Open ${photo.title}`);
      const thumbnail = document.createElement('img');
      thumbnail.src = photo.image;
      thumbnail.alt = photo.alt;
      thumbnail.loading = 'lazy';
      if (photo.image.startsWith('/media/') && photo.image.endsWith('-960.webp')) {
        thumbnail.srcset = `${photo.image.replace('-960.webp', '-480.webp')} 480w, ${photo.image} 960w`;
        thumbnail.sizes = '(max-width: 560px) 45vw, 180px';
      }
      card.append(thumbnail);
      card.addEventListener('click', () => {
        index = photoIndex;
        displayPhoto();
        dialog.showModal();
      });
      return card;
    }));
  }

  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  renderLocations(document.querySelector('#photo-albums'), ['Library', ...albums], albumIndex => {
    const place = albums[albumIndex - 1];
    visible = place ? photos.filter(photo => photo.place === place) : photos;
    document.querySelector('#photo-library-title').textContent = place || 'Library';
    render();
  });
  render();
}

export function initializeLibraries(projects, photos) {
  initializeFinder(projects);
  initializePhotos(photos);
}
