# MCU Story Tracker

A free, fan-made checklist for watching the Marvel Cinematic Universe in an order that makes sense.
Live at **[mcu.mdrahim.com](https://mcu.mdrahim.com/)**.

Every live-action Marvel Studios title is on the list. A title unlocks once you've watched or skipped the stories it builds on, so you always know what to watch next.

## Features

- **Real posters and a poster wall.** Every title shows its official poster, and the top of the page and each title's panel use its backdrop still. Switch the watchlist between a list and a poster wall (press `G`). If an image can't load, or you choose "Designed" posters in the menu, each title falls back to its own typographic poster, drawn in CSS from a colour palette and a motif.
- **Where to watch.** Each title's panel lists the services that stream, rent or sell it in your country (data from JustWatch through TMDB, refreshed weekly). Pick another country from the list there.
- **Release reminders.** Add an upcoming release to your calendar from its panel or the "Get ready for" card, or add every upcoming release at once from the menu.
- **Official trailers.** Play any title's trailer from its panel, from "Up next", or with `T`. Trailers come from the studios' YouTube channels, play in YouTube's privacy-enhanced mode, and load nothing until you press play.
- **Your film strip.** One frame per story. Each frame fills with the title's poster once you've watched it, so your progress builds into a strip of the saga.
- **Release or timeline order.** Follow the order titles came out, or Marvel's in-universe timeline.
- **Story locks.** Titles unlock when their prerequisites are watched or skipped. Turn locks off to watch in any order.
- **Path planner.** Pick a title, such as the next Avengers film, and get the shortest set of stories that lead to it, with time left and a finish date.
- **Tonight's lineup.** Say how much time you have and get what fits, down to the episode.
- **Episode tracking** for every series, with "continue watching".
- **Ratings, notes and a watch log.** Rate what you've seen, keep notes, and see when you watched each title.
- **Your stats.** Hours watched, phase-by-phase progress, a finish date at your pace, your favourites, and a share card with your top-rated or latest posters that you can download or post.
- **Spoiler-safe recaps.** Recaps stay blurred until you tap them, and the tracker offers one when you skip a title.
- **Story map.** See how every title connects. It can be laid out left to right or top to bottom.
- **Progress you own.** Progress is saved in your browser. You can share it as a link, download a backup file, or import it on another device.
- **Works offline** and can be installed as an app (PWA). Posters you've seen are kept for offline use.
- Light and dark themes, keyboard shortcuts (press `?`), screen-reader labels, and reduced-motion support.

## Project layout

```
index.html               Page markup, meta tags and content security policy
assets/css/styles.css    Styles
assets/js/data.js        All title data and poster palettes (edit this to add or update titles)
assets/js/media.js       Real posters, backdrops, trailers and IMDb links for each title
assets/js/app.js         App logic
assets/js/theme.js       Applies the saved theme before first paint
assets/img/              Logo, icons and the social share image
sw.js                    Service worker (offline support)
manifest.webmanifest     App install metadata
scripts/check-data.js    Data and file-reference checks (also run in CI)
scripts/check-media.js   Online check that every poster, backdrop and trailer still loads
scripts/fetch-watch.js   Refreshes assets/watch/ (where-to-watch data) from TMDB; needs a TMDB token
assets/watch/            Where-to-watch data, one small JSON file per country
```

No build step is needed. GitHub Pages serves these files as they are.

## Run it locally

Any static file server works. For example:

```sh
python -m http.server 8000
```

Then open http://localhost:8000. Offline support only runs over `https` or on `localhost`.

## Add or update a title

1. Open `assets/js/data.js`. The field list is at the top of the file.
2. Add the title in release order inside its phase. Give it a new, permanent `id`. Saved progress uses these ids, so never rename one.
3. Set `buildsOn` to the titles it directly depends on, and `timeline` to its in-universe position.
4. Add a poster palette for it to `MCU.art` at the bottom of the file: background, text and accent colours plus a motif. The text colour needs at least 4.5:1 contrast with the background.
5. Add its media to `assets/js/media.js`: the TMDB page, IMDb id, poster and backdrop files, and the YouTube id of the official trailer. The field list is at the top of that file. Anything you leave out falls back to the typographic poster or a search link.
6. Run the checks:

   ```sh
   node scripts/check-data.js
   node scripts/check-media.js
   ```

   The second one needs an internet connection. A weekly GitHub workflow also runs it, so you get an email if a trailer is taken down.
7. To show where the new title streams, refresh the where-to-watch data (or wait for the weekly workflow to do it):

   ```sh
   node scripts/fetch-watch.js
   ```

   It needs a TMDB API Read Access Token (free, from themoviedb.org > Settings > API), either in the `TMDB_TOKEN` environment variable or in a `.tmdb-token` file in the project root. Git ignores that file. The weekly workflow reads the same token from a repository secret named `TMDB_TOKEN`.

8. If you changed CSS or JS, bump the `?v=` value in `index.html` and the `CACHE` name in `sw.js` so browsers pick up the new files.

## Deployment

The site is served by GitHub Pages from the `main` branch, with the custom domain in `CNAME`. Pushing to `main` publishes it. The **Check data** workflow runs the checks on every push and pull request.

## Disclaimer

Fan-made and unofficial. Not affiliated with, endorsed by or sponsored by Marvel, Disney or IMDb. Ratings are IMDb user scores and change over time.

Poster and backdrop images come from [TMDB](https://www.themoviedb.org/) and belong to their studios. This site uses TMDB images and data but is not endorsed or certified by TMDB. Where-to-watch data comes from [JustWatch](https://www.justwatch.com/) through TMDB. Trailers are embedded from YouTube.

## License

Code is released under the [MIT License](LICENSE). Marvel titles and characters belong to their owners.
