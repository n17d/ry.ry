window.ARCHIVE = {
    store: 'ryry.music',
    published: 'PUBLISHED_MUSIC',
    words: { one: 'music', many: 'albums or songs', file: 'music', title: 'Albums & songs' },
    types: { album: 'Album', song: 'Song' },
    statuses: {
        listening: 'Listening', completed: 'Listened', hold: 'On hold',
        dropped: 'Dropped', planned: 'Plan to listen'
    },
    credit: { field: 'artist', stat: 'Artists' },
    sources: [
        { name: 'albums', search: words => searchItunes(words, 'album', 'album') },
        { name: 'songs', search: words => searchItunes(words, 'song', 'song') }
    ]
};
