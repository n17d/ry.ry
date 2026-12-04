# ry.ry

My personal digital archive: the games I play, things I build, and the movies, shows and music I love.

**Live site:** https://n17d.github.io/ry.ry/

## Pages

| Page | What it shows |
|---|---|
| [Home](index.html) | Profile, Discord status and live activity |
| [Games](games.html) | Games I've played, with status, score and hours |
| [Projects](projects.html) | Things I've built |
| [Movies & Shows](movies.html) | What I've watched, with status, score and episodes |
| [Music](music.html) | Albums and songs, with status and score |

## Live activity

The homepage shows what I'm doing on Discord right now, using [Lanyard](https://github.com/Phineas/lanyard):

- **Game first:** the game I'm playing, with its icon and play time.
- **Then Spotify:** the song I'm listening to, with its progress.
- **Then anything else:** any other Discord activity.

It updates about every 30 seconds. The header also shows my Discord status and username.

## Updating the archives

The archive pages are a static site, so edits are saved in your browser until you publish them:

1. Open a page locally (or add `?edit` to its URL) to show the search and editing tools.
2. Add and rate entries.
3. Click **Export** and replace the matching file in `data/` (`games.js`, `movies.js` or `music.js`).
4. Commit and push.

Projects are edited by hand in `data/projects.js`.

## Running it locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8765
```

Then go to http://localhost:8765.

## Data sources

No API keys are needed.

- Games and movies: [Wikipedia](https://en.wikipedia.org)
- Shows: [TVmaze](https://www.tvmaze.com)
- Music: Apple's iTunes Search
- Live activity: [Lanyard](https://github.com/Phineas/lanyard) and Discord

## Files

```
index.html, games.html, movies.html, music.html, projects.html
css/    style.css (shared), games.css (archive pages), projects.css
js/     script.js (homepage), archive.js (shared archive code),
        games.js / movies.js / music.js (archive settings), projects.js
data/   published archive lists and projects
images/ avatar and favicon
```
