import { rename, rm, writeFile } from 'node:fs/promises';

const file = new URL('../.activity.json', import.meta.url);
const temporary = new URL('../.activity.json.tmp', import.meta.url);
const { DISCORD_BOT_TOKEN, DISCORD_USER_ID, DISCORD_GUILD_ID } = process.env;

if (!DISCORD_BOT_TOKEN) {
  console.error('Configure the Discord bot in .env.activity.');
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

let timer;
let pending;
let stopping = false;

async function update() {
  const presence = discord?.isReady()
    ? discord.guilds.cache.get(DISCORD_GUILD_ID)?.presences.cache.get(DISCORD_USER_ID)
    : undefined;
  const game = presence?.activities.find(activity => activity.type === playingType)?.name;
  const snapshot = { updatedAt: Date.now(), game };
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
