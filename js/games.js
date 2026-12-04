window.ARCHIVE = {
    store: 'ryry.games',
    published: 'PUBLISHED_GAMES',
    words: { one: 'game', many: 'games', file: 'games', title: 'Games' },
    statuses: {
        playing: 'Playing', completed: 'Completed', hold: 'On hold',
        dropped: 'Dropped', planned: 'Plan to play'
    },
    amount: { field: 'hours', stat: 'Hours', suffix: ' h' },
    sources: [
        { name: 'games', search: words => searchWikipedia(words, 'Infobox video game', / \([^)]*video game[^)]*\)$/) }
    ]
};
