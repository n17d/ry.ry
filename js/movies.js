window.ARCHIVE = {
    store: 'ryry.movies',
    published: 'PUBLISHED_MOVIES',
    words: { one: 'title', many: 'movies', file: 'movies', title: 'Titles' },
    types: { movie: 'Movie', show: 'Show' },
    statuses: {
        watching: 'Watching', completed: 'Completed', hold: 'On hold',
        dropped: 'Dropped', planned: 'Plan to watch'
    },
    amount: { field: 'episodes', stat: 'Episodes', suffix: ' eps', only: 'show' },
    sources: [
        { name: 'movies', search: words => searchWikipedia(words, 'Infobox film', / \([^)]*film[^)]*\)$/, 'movie') },
        { name: 'shows', search: words => searchTvmaze(words, 'show') }
    ]
};
