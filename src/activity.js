const activity = document.querySelector('.hero-activity');
const musicCard = activity.querySelector('[data-activity="music"]');
const recentCard = activity.querySelector('[data-activity="recent"]');
const gameCard = activity.querySelector('[data-activity="game"]');

function showCard(card, text) {
  card.hidden = !text;
  card.querySelector('strong').textContent = text || '';
}

const endpoint = import.meta.env.VITE_ACTIVITY_URL ||
  (import.meta.env.DEV ? '/activity.json' : undefined);

function formatTrack(track) {
  return typeof track?.title === 'string' && typeof track.artist === 'string'
    ? `${track.title} · ${track.artist}` : '';
}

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
  showCard(musicCard, fresh ? formatTrack(snapshot.music) : '');
  showCard(recentCard, fresh ? formatTrack(snapshot.recent) : '');
  showCard(gameCard, fresh && typeof snapshot.game === 'string' ? snapshot.game : '');
  activity.hidden = musicCard.hidden && recentCard.hidden && gameCard.hidden;
}

if (endpoint) {
  refreshActivity();
  setInterval(refreshActivity, 15000);
}
