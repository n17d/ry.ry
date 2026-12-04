// Paste your Discord user ID (a long number) between the quotes.
// Keep the quotes: the number is too long for JavaScript without them.
const DISCORD_ID = '455423034136723490';

// Apps Discord reports as "playing" that aren't games. They still show, but Spotify comes first.
const NOT_GAMES = ['visual studio code', 'code', 'cursor', 'visual studio', 'figma',
    'photoshop', 'adobe photoshop', 'blender', 'obs studio', 'wallpaper engine'];

const REFRESH_MS = 30000;
const $ = id => document.getElementById(id);

function findGame(activities) {
    // Type 0 is "Playing". Music, streaming, watching and custom statuses have other types.
    return (activities || []).find(a =>
        a.type === 0 && a.name && !NOT_GAMES.includes(a.name.toLowerCase()));
}

function gameImage(game) {
    const image = game.assets?.large_image;
    if (!image) return '';
    if (image.startsWith('mp:')) return 'https://media.discordapp.net/' + image.slice(3);
    return /^\d+$/.test(image) && game.application_id
        ? `https://cdn.discordapp.com/app-assets/${game.application_id}/${image}.png` : '';
}

// Many games send no artwork, so look up the app's own icon on Discord.
const icons = new Map();
async function appIcon(id) {
    if (!/^\d+$/.test(id || '')) return '';
    if (icons.has(id)) return icons.get(id);
    try {
        const response = await fetch(`https://discord.com/api/v10/applications/${id}/rpc`, {
            signal: AbortSignal.timeout(5000)
        });
        if (!response.ok) throw new Error(response.status);
        const { icon } = await response.json();
        icons.set(id, icon ? `https://cdn.discordapp.com/app-icons/${id}/${icon}.png?size=256` : '');
    } catch (err) {
        console.warn('Could not load the app icon:', err);
        icons.set(id, '');
    }
    return icons.get(id);
}

// 75000 -> "1:15", 4500000 -> "1:15:00"
function clock(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const pad = n => String(n).padStart(2, '0');
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    return (hours ? `${hours}:${pad(minutes)}` : minutes) + ':' + pad(total % 60);
}

// Discord activity types. Custom statuses (4) are text, not an activity.
const TYPES = {
    0: ['Current activity', 'USING'],
    1: ['Currently streaming', 'STREAMING'],
    2: ['Currently listening', 'LISTENING'],
    3: ['Currently watching', 'WATCHING'],
    5: ['Currently competing', 'COMPETING']
};

// Order: game, then Spotify, then any other activity.
function pickActivity(data) {
    const game = findGame(data.activities);
    if (game) return {
        heading: 'Currently playing',
        label: 'CURRENT GAME',
        title: game.name,
        start: game.timestamps?.start,
        appId: game.application_id,
        image: gameImage(game)
    };
    const song = data.listening_to_spotify && data.spotify;
    if (song) return {
        heading: 'Currently listening',
        label: 'SPOTIFY',
        title: song.song || 'Spotify',
        detail: (song.artist || '').replaceAll('; ', ', '),
        start: song.timestamps?.start,
        end: song.timestamps?.end,
        image: song.album_art_url || ''
    };
    const other = (data.activities || []).find(a => a.name && TYPES[a.type]);
    if (other) return {
        heading: TYPES[other.type][0],
        label: TYPES[other.type][1],
        title: other.name,
        start: other.timestamps?.start,
        end: other.timestamps?.end,
        appId: other.application_id,
        image: gameImage(other)
    };
    return null;
}

let shown = null;
let refetchedFor = null;

function tick() {
    const { start, end } = shown || {};
    const length = start && end > start ? end - start : 0;
    const elapsed = start ? Math.max(0, Date.now() - start) : 0;
    $('activityTimer').hidden = !start;
    $('activityProgress').hidden = !length;
    if (!start) return;
    if (!length) {
        $('activityTimer').textContent = clock(elapsed) + ' elapsed';
        return;
    }
    const position = Math.min(elapsed, length);
    $('activityTimer').textContent = `${clock(position)} / ${clock(length)}`;
    $('activityProgressBar').style.width = position / length * 100 + '%';
    // Ask once for the next song as this one ends.
    if (elapsed > length + 1500 && refetchedFor !== end && !document.hidden) {
        refetchedFor = end;
        updateActivity();
    }
}

function showActivity(activity, message) {
    shown = activity;
    tick();
    $('liveIndicator').classList.toggle('idle', !activity);
    $('liveText').textContent = activity ? 'ACTIVE' : 'IDLE';
    $('activityHeading').textContent = activity ? activity.heading : 'Current activity';
    $('gameLabel').hidden = !activity;
    $('gameLabel').textContent = activity ? activity.label : '';
    $('gameName').textContent = activity ? activity.title : message;
    $('gameTime').textContent = activity?.detail || '';

    const cover = $('gameCover');
    const letter = document.createElement('span');
    letter.textContent = activity ? activity.title[0].toUpperCase() : '–';
    const url = activity ? activity.image : '';
    if (url && cover.dataset.url === url) return;
    cover.dataset.url = url;
    if (!url) { cover.replaceChildren(letter); return; }
    const img = document.createElement('img');
    img.alt = '';
    img.onerror = () => { if (img.isConnected) cover.replaceChildren(letter); };
    img.src = url;
    cover.replaceChildren(img);
}

const STATUSES = {
    online: 'ONLINE',
    idle: 'IDLE',
    dnd: 'DO NOT DISTURB',
    offline: 'OFFLINE'
};

// Shows your Discord status in the top bar. Invisible appears as offline.
function showStatus(status) {
    const known = STATUSES[status] ? status : 'unknown';
    $('discordStatus').dataset.status = known;
    $('discordStatusText').textContent = STATUSES[status] || 'STATUS UNKNOWN';
}

// Shows your current Discord username, linking to your profile.
function showHandle(user) {
    const link = $('discordHandle');
    link.href = 'https://discord.com/users/' + DISCORD_ID;
    if (user?.username) link.textContent = '@' + user.username;
}

async function updateActivity() {
    if (!DISCORD_ID) {
        showStatus(null);
        showActivity(null, 'Live activity not set up');
        return;
    }
    try {
        const response = await fetch('https://api.lanyard.rest/v1/users/' + DISCORD_ID, { cache: 'no-store' });
        const result = await response.json();
        if (!result.success) throw new Error(result.error?.message || response.status);
        showStatus(result.data.discord_status);
        showHandle(result.data.discord_user);
        const activity = pickActivity(result.data);
        if (activity && !activity.image) activity.image = await appIcon(activity.appId);
        showActivity(activity, 'Nothing right now');
    } catch (err) {
        console.error('Could not load live activity:', err);
        showStatus(null);
        showActivity(null, 'Activity unavailable');
    }
}

updateActivity();
if (DISCORD_ID) {
    setInterval(() => { if (!document.hidden) updateActivity(); }, REFRESH_MS);
    setInterval(() => { if (!document.hidden) tick(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) updateActivity(); });
}
