import { execFile } from 'node:child_process';
import { rename, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);
const file = new URL('../.activity.json', import.meta.url);
const temporary = new URL('../.activity.json.tmp', import.meta.url);
const shareMusic = process.argv.includes('--music');
const { APPLE_MUSIC_DEVELOPER_TOKEN, APPLE_MUSIC_USER_TOKEN } = process.env;
const shareHistory = Boolean(APPLE_MUSIC_DEVELOPER_TOKEN && APPLE_MUSIC_USER_TOKEN);
const { DISCORD_BOT_TOKEN, DISCORD_USER_ID, DISCORD_GUILD_ID } = process.env;

if (Boolean(APPLE_MUSIC_DEVELOPER_TOKEN) !== Boolean(APPLE_MUSIC_USER_TOKEN)) {
  console.error('Recently Played requires both Apple Music tokens.');
  process.exit(1);
}
if (!shareMusic && !shareHistory && !DISCORD_BOT_TOKEN) {
  console.error('Pass --music or configure Apple Music history or Discord in .env.activity.');
  process.exit(1);
}

let discord;
let playingType;
if (DISCORD_BOT_TOKEN) {
  if (!/^\d{17,20}$/.test(DISCORD_USER_ID ?? '') || !/^\d{17,20}$/.test(DISCORD_GUILD_ID ?? '')) {
    console.error('Set DISCORD_USER_ID and DISCORD_GUILD_ID to valid Discord IDs.');
    process.exit(1);
  }
  const { Client, GatewayIntentBits, ActivityType } = await import('discord.js');
  playingType = ActivityType.Playing;
  discord = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildPresences],
  });
  discord.on('error', () => console.error('Discord connection error.'));
  try { await discord.login(DISCORD_BOT_TOKEN); }
  catch {
    console.error('Discord login failed. Check the bot token and Guild Presences intent.');
    process.exit(1);
  }
}

async function readMusic() {
  if (!shareMusic) return;
  const { stdout } = await run('/usr/bin/osascript', ['-e', `
    if application "Music" is not running then return ""
    tell application "Music"
      if player state is not playing then return ""
      return (name of current track) & linefeed & (artist of current track)
    end tell
  `], { timeout: 12000 });
  const [title, artist] = stdout.trim().split('\n');
  if (title && artist) return { title, artist };
}

let recentTrack;
let nextHistoryRefresh = 0;

async function readRecentTrack() {
  if (!shareHistory) return;
  if (Date.now() < nextHistoryRefresh) return recentTrack;

  nextHistoryRefresh = Date.now() + 60000;
  try {
    const response = await fetch('https://api.music.apple.com/v1/me/recent/played/tracks?limit=1', {
      headers: {
        Authorization: `Bearer ${APPLE_MUSIC_DEVELOPER_TOKEN}`,
        'Music-User-Token': APPLE_MUSIC_USER_TOKEN,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { data } = await response.json();
    const track = data?.[0]?.attributes;
    recentTrack = track?.name && track?.artistName
      ? { title: track.name, artist: track.artistName }
      : undefined;
  } catch (error) {
    recentTrack = undefined;
    console.error('Apple Music history unavailable:', error.message);
  }
  return recentTrack;
}

let timer;
let pending;
let stopping = false;
let musicErrorShown = false;

async function update() {
  let music;
  try { music = await readMusic(); }
  catch {
    if (!musicErrorShown) console.error('Music is unavailable. Check macOS Automation permissions.');
    musicErrorShown = true;
  }
  const presence = discord?.isReady()
    ? discord.guilds.cache.get(DISCORD_GUILD_ID)?.presences.cache.get(DISCORD_USER_ID)
    : undefined;
  const game = presence?.activities.find(activity => activity.type === playingType)?.name;
  const recent = await readRecentTrack();
  const snapshot = { updatedAt: Date.now(), music, recent, game };
  await writeFile(temporary, JSON.stringify(snapshot));
  await rename(temporary, file);
}

function schedule() {
  if (stopping) return;
  pending = update().catch(() => console.error('Could not update the local activity file.'));
  pending.then(() => { if (!stopping) timer = setTimeout(schedule, 10000); });
}

async function stop() {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  await pending;
  discord?.destroy();
  await Promise.all([file, temporary].map(path => rm(path, { force: true })));
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
console.log('Writing activity for the local portfolio preview. Stop with Ctrl+C.');
schedule();
