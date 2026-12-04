// Shared by games.html, movies.html and music.html. Each page sets window.ARCHIVE first.
const { store: STORE, published: PUBLISHED, statuses: STATUSES, amount: AMOUNT, credit: CREDIT,
    types: TYPES, sources: SOURCES, words: WORDS } = window.ARCHIVE;
const SCORES = ['Not rated', 'Appalling', 'Horrible', 'Very bad', 'Bad', 'Average',
    'Fine', 'Good', 'Very good', 'Great', 'Masterpiece'];

// Editing is on when opened locally, or with ?edit. It only changes this browser's copy.
const canEdit = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1'].includes(location.hostname) ||
    new URLSearchParams(location.search).has('edit');

const $ = id => document.getElementById(id);
const form = $('editorForm');
const safeUrl = url => /^https:\/\//.test(url || '') ? url : '';

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function clean(list) {
    if (!Array.isArray(list)) throw new Error('Not an archive list');
    return list.filter(g => g && g.title).map(g => ({
        id: String(g.id || crypto.randomUUID()),
        title: String(g.title),
        cover: safeUrl(g.cover),
        url: safeUrl(g.url),
        year: String(g.year || ''),
        status: STATUSES[g.status] ? g.status : 'planned',
        score: Math.min(10, Math.max(0, Math.round(Number(g.score) || 0))),
        ...(AMOUNT && { [AMOUNT.field]: Math.max(0, Number(g[AMOUNT.field]) || 0) }),
        ...(CREDIT && { [CREDIT.field]: String(g[CREDIT.field] || '') }),
        ...(TYPES && { type: TYPES[g.type] ? g.type : Object.keys(TYPES)[0] }),
        notes: String(g.notes || ''),
        added: Number(g.added) || 0
    }));
}

function load() {
    if (canEdit) {
        try {
            const saved = localStorage.getItem(STORE);
            if (saved) return clean(JSON.parse(saved));
        } catch (err) { console.error('Could not read saved games', err); }
    }
    return clean(window[PUBLISHED] || []);
}

let games = load();
let tab = 'all';
let current = null;

function save() {
    try {
        localStorage.setItem(STORE, JSON.stringify(games));
    } catch (err) {
        $('searchStatus').textContent = 'Could not save in this browser. Export now to keep your changes.';
    }
    render();
}

function cover(game) {
    const box = el('div', 'cover');
    const letter = () => box.replaceChildren(el('span', '', game.title[0].toUpperCase()));
    if (game.cover) {
        const img = el('img');
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = letter;
        img.src = game.cover;
        box.append(img);
    } else letter();
    return box;
}

function card(game) {
    const node = el(canEdit ? 'button' : 'article', 'game-card');
    const info = el('div', 'info');
    info.append(
        el('span', 'state ' + game.status, STATUSES[game.status]),
        el('h3', '', game.title),
        el('p', '', [CREDIT && game[CREDIT.field], TYPES?.[game.type], game.year, AMOUNT && game[AMOUNT.field] ? game[AMOUNT.field] + AMOUNT.suffix : ''].filter(Boolean).join(' · '))
    );
    if (game.notes) info.append(el('p', 'notes', game.notes));
    const score = el('span', 'score', game.score ? '★ ' + game.score : '–');
    score.title = SCORES[game.score];
    node.append(cover(game), score, info);
    if (canEdit) {
        node.type = 'button';
        node.onclick = () => openEditor(game);
    }
    return node;
}

function render() {
    const rated = games.filter(g => g.score);
    const stats = [
        [WORDS.title, games.length],
        [STATUSES.completed, games.filter(g => g.status === 'completed').length],
        ['Mean score', rated.length ? (rated.reduce((s, g) => s + g.score, 0) / rated.length).toFixed(1) : '–'],
        AMOUNT ? [AMOUNT.stat, Math.round(games.reduce((s, g) => s + g[AMOUNT.field], 0))]
            : [CREDIT.stat, new Set(games.map(g => normalize(g[CREDIT.field])).filter(Boolean)).size]
    ];
    $('stats').replaceChildren(...stats.map(([name, value]) => {
        const item = el('div');
        item.append(el('strong', '', value), el('span', '', name));
        return item;
    }));

    $('tabs').replaceChildren(...Object.entries({ all: 'All', ...STATUSES }).map(([key, name]) => {
        const count = key === 'all' ? games.length : games.filter(g => g.status === key).length;
        const button = el('button', key === tab ? 'active' : '', `${name} ${count}`);
        button.setAttribute('aria-pressed', key === tab);
        button.onclick = () => { tab = key; render(); };
        return button;
    }));

    const query = $('filterInput').value.trim().toLowerCase();
    const byTitle = (a, b) => a.title.localeCompare(b.title);
    const sorts = {
        title: byTitle,
        score: (a, b) => b.score - a.score || byTitle(a, b),
        added: (a, b) => b.added - a.added
    };
    const shown = games
        .filter(g => (tab === 'all' || g.status === tab) &&
            (!TYPES || !$('typeFilter').value || g.type === $('typeFilter').value) && `${g.title} ${CREDIT ? g[CREDIT.field] : ''}`.toLowerCase().includes(query))
        .sort(sorts[$('sort').value]);
    const empty = games.length ? `No ${WORDS.many} match.`
        : canEdit ? `No ${WORDS.many} yet. Search above to add one.` : `No ${WORDS.many} yet.`;
    $('grid').replaceChildren(...(shown.length ? shown.map(card) : [el('p', 'note', empty)]));
}

function openEditor(game) {
    current = game;
    const exists = games.some(g => g.id === game.id);
    $('editorTitle').textContent = (exists ? 'Edit ' : 'Add ') + WORDS.one;
    $('removeBtn').hidden = !exists;
    for (const name of ['title', 'cover', 'status', 'score', 'year', 'notes']) form.elements[name].value = game[name];
    if (AMOUNT) form.elements[AMOUNT.field].value = game[AMOUNT.field] || '';
    if (CREDIT) form.elements[CREDIT.field].value = game[CREDIT.field];
    if (TYPES) form.elements.type.value = game.type;
    syncAmount();
    $('editor').showModal();
}

function syncAmount() {
    if (!AMOUNT) return;
    const input = form.elements[AMOUNT.field];
    input.closest('label').hidden = !!AMOUNT.only && form.elements.type.value !== AMOUNT.only;
}

function newGame(values = {}) {
    return clean([{ title: ' ', status: 'completed', added: Date.now(), ...values }])[0];
}

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Versions and remasters often share one article, reachable by redirect titles.
// Offer the redirects that match a search the article's own title doesn't.
function alternateTitles(page, words) {
    const wanted = normalize(words).split(' ');
    const matches = title => wanted.every(word => normalize(title).includes(word));
    if (matches(page.title)) return [];
    const seen = new Set();
    return (page.redirects || []).map(r => r.title)
        .filter(title => {
            const key = normalize(title);
            return matches(title) && !seen.has(key) && seen.add(key);
        })
        .sort((a, b) => a.length - b.length)
        .slice(0, 3);
}

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    return response.json();
}

async function searchWikipedia(words, template, suffix, type) {
    const params = new URLSearchParams({
        action: 'query', format: 'json', formatversion: 2, origin: '*',
        generator: 'search', gsrlimit: 12,
        gsrsearch: `${words}* hastemplate:"${template}"`,
        prop: 'pageimages|description|info|redirects', inprop: 'url',
        rdprop: 'title', rdnamespace: 0, rdlimit: 'max',
        piprop: 'thumbnail', pithumbsize: 330, pilicense: 'any', pilimit: 12
    });
    const data = await getJson('https://en.wikipedia.org/w/api.php?' + params);
    if (data.error) throw new Error(data.error.info);
    const entries = (data.query?.pages || []).sort((a, b) => a.index - b.index).flatMap(page => [
        ...alternateTitles(page, words).map(alias => ({ page, alias })),
        { page }
    ]);
    return entries.map(({ page, alias }) => ({
        id: 'wiki-' + page.pageid + (alias ? '-' + normalize(alias) : ''),
        title: (alias || page.title).replace(suffix, ''),
        cover: page.thumbnail?.source.split('?')[0],
        url: page.fullurl,
        // The article's year may belong to a different version.
        year: alias ? '' : page.description?.match(/\b(?:19|20)\d\d\b/)?.[0],
        type
    }));
}

async function searchTvmaze(words, type) {
    const list = await getJson('https://api.tvmaze.com/search/shows?' + new URLSearchParams({ q: words }));
    return list.map(({ show }) => ({
        id: 'tvmaze-' + show.id,
        title: show.name,
        cover: show.image?.medium,
        url: show.url,
        year: show.premiered?.slice(0, 4),
        type
    }));
}

async function searchItunes(words, entity, type) {
    const params = new URLSearchParams({ term: words, media: 'music', entity, limit: 12 });
    const data = await getJson('https://itunes.apple.com/search?' + params);
    return data.results.map(item => ({
        id: `itunes-${item.trackId || item.collectionId}`,
        title: item.trackName || item.collectionName,
        artist: item.artistName,
        cover: item.artworkUrl100?.replace('100x100bb', '600x600bb'),
        url: item.trackViewUrl || item.collectionViewUrl,
        year: item.releaseDate?.slice(0, 4),
        type
    }));
}

let searchId = 0;
async function search(text) {
    const id = ++searchId;
    // Strip search-operator characters.
    const words = text.replace(/[^\p{L}\p{N}'.&-]+/gu, ' ').trim();
    $('results').replaceChildren();
    if (!words) { $('searchStatus').textContent = ''; return; }
    $('searchStatus').textContent = 'Searching…';
    const settled = await Promise.allSettled(SOURCES.map(source => source.search(words)));
    if (id !== searchId) return;
    const failed = SOURCES.filter((source, i) => settled[i].status === 'rejected').map(source => source.name);
    settled.forEach(result => { if (result.reason) console.error(result.reason); });
    const lists = settled.filter(result => result.value).map(result => result.value);
    // Alternate between sources so neither buries the other.
    const found = [];
    for (let i = 0; i < Math.max(0, ...lists.map(list => list.length)); i++) {
        for (const list of lists) if (list[i]) found.push(list[i]);
    }
    // Exact titles first, then titles containing every search word.
    const wanted = normalize(words);
    const rank = item => {
        const name = normalize(item.title);
        const credit = CREDIT ? normalize(item[CREDIT.field]) : '';
        if (name === wanted || credit === wanted) return 0;
        const parts = `${name} ${credit}`.split(' ');
        return wanted.split(' ').every(word => parts.some(part => part.startsWith(word))) ? 1 : 2;
    };
    found.sort((a, b) => rank(a) - rank(b));
    $('searchStatus').textContent = failed.length
        ? `Search failed: ${failed.join(', ')}. Check your connection or add it manually.`
        : found.length ? '' : 'Nothing found. Try another title or add it manually.';
    $('results').replaceChildren(...found.map(values => {
        const game = newGame(values);
        const owned = games.some(g => g.id === game.id);
        const button = el('button', 'result');
        const label = el('span', '', game.title);
        label.append(el('small', '', owned ? 'In your archive'
            : [CREDIT && game[CREDIT.field], TYPES?.[game.type], game.year].filter(Boolean).join(' · ')));
        button.append(cover(game), label);
        button.onclick = () => openEditor(games.find(g => g.id === game.id) || game);
        return button;
    }));
}

for (const [key, name] of Object.entries(STATUSES)) form.elements.status.add(new Option(name, key));
SCORES.forEach((name, n) => form.elements.score.add(new Option(n ? `${n} – ${name}` : name, n)));

if (TYPES) {
    for (const [key, name] of Object.entries(TYPES)) {
        form.elements.type.add(new Option(name, key));
        $('typeFilter').add(new Option(name + 's', key));
    }
    form.elements.type.onchange = syncAmount;
    $('typeFilter').onchange = render;
}

form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    values.title = values.title.trim();
    if (!values.title) return;
    if (AMOUNT && form.elements[AMOUNT.field].closest('label').hidden) values[AMOUNT.field] = 0;
    const game = clean([{ ...current, ...values }])[0];
    const index = games.findIndex(g => g.id === game.id);
    if (index < 0) games.push(game); else games[index] = game;
    $('editor').close();
    $('results').replaceChildren();
    $('searchInput').value = '';
    $('searchStatus').textContent = '';
    save();
};
$('cancelBtn').onclick = () => $('editor').close();
$('removeBtn').onclick = () => {
    if (!confirm(`Remove ${current.title} from your archive?`)) return;
    games = games.filter(g => g.id !== current.id);
    $('editor').close();
    save();
};
$('searchForm').onsubmit = event => { event.preventDefault(); search($('searchInput').value); };
$('manualBtn').onclick = () => {
    const game = newGame();
    game.title = $('searchInput').value.trim();
    openEditor(game);
};
$('filterInput').oninput = render;
$('sort').onchange = render;

$('exportBtn').onclick = () => {
    const text = 'window.' + PUBLISHED + ' = ' + JSON.stringify(games, null, 2) + ';\n';
    const link = el('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    link.download = WORDS.file + '.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
        const text = await file.text();
        const list = clean(JSON.parse(text.replace(new RegExp('^\\s*window\\.' + PUBLISHED + '\\s*=\\s*'), '').replace(/;\s*$/, '')));
        if (games.length && !confirm(`Replace your ${games.length} ${WORDS.many} with ${list.length} from this file?`)) return;
        games = list;
        save();
    } catch (err) {
        $('searchStatus').textContent = `That file is not a ${WORDS.file} export.`;
    }
};

$('addPanel').hidden = !canEdit;
render();
