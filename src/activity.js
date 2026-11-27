const activity = document.querySelector('.hero-activity');
const musicCard = activity.querySelector('[data-activity="music"]');
const gameCard = activity.querySelector('[data-activity="game"]');

function showCard(card, text) {
  card.hidden = !text;
  card.querySelector('strong').textContent = text || '';
}

const endpoint = import.meta.env.VITE_ACTIVITY_URL ||
  (import.meta.env.DEV ? '/activity.json' : undefined);

async function refreshActivity() {
  let snapshot;
  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) snapshot = await response.json();
  } catch { /* Activity is optional. */ }

  const age = Date.now() - snapshot?.updatedAt;
  const fresh = age >= 0 && age < 45000;
  const song = fresh && snapshot.music;
  showCard(musicCard, song && typeof song.title === 'string' && typeof song.artist === 'string'
    ? `${song.title} · ${song.artist}` : '');
  showCard(gameCard, fresh && typeof snapshot.game === 'string' ? snapshot.game : '');
  activity.hidden = musicCard.hidden && gameCard.hidden;
}

if (endpoint) {
  refreshActivity();
  setInterval(refreshActivity, 15000);
}
