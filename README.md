# MovieFlix

[Open the GitHub Pages demo](https://sakshi13-m.github.io/Movie-List-App/)

MovieFlix is a React, TypeScript, and SCSS movie discovery app. Browse the live TMDB catalogue by genre, release year, original language, and minimum TMDB rating, or search by title and release year. MovieFlix does not stream films.

Start with one-tap quick picks like 8+ Thrillers and Korean Cinema, or apply your own filters. Movie cards keep synopses collapsed until you want to read them.

Likes and the separate Watchlist stay in the current browser without an account. **Where to watch** checks for Indian subscription, free, rental, and purchase options (availability by JustWatch via TMDB) and always includes an India JustWatch search link. In-app options require the latest Cloudflare Worker; until that is deployed, the JustWatch link still works. The app uses only live TMDB for discovery; the former curated collection and its separate suggestions are no longer displayed.

## Run locally

```sh
npm ci
npm start
```

Configure the TMDB endpoint below, then open [http://localhost:3000](http://localhost:3000). Run `npm test` for the demo's interaction tests.

## Configure the live TMDB catalogue

1. Request a TMDB **API Read Access Token** under your [TMDB API settings](https://www.themoviedb.org/settings/api). If an older token was committed, revoke it before using a fresh one. Never put the token in GitHub Pages, client environment variables, source control, or chat.
2. Deploy the `worker/` directory to a Cloudflare Worker on your account. From that directory run `npx wrangler deploy`, then `npx wrangler secret put TMDB_READ_TOKEN` and enter the token in Wrangler's secret prompt. Use the Workers Free plan if you want to avoid charges. `ALLOWED_ORIGINS` defaults to the project's GitHub Pages origin; for local testing, explicitly add your localhost origin and remove it before production.
3. Set the **non-secret** repository Actions variable `TMDB_PROXY_URL` to the Worker's complete HTTPS URL with `/api/movies` appended. Trigger the Pages workflow again. For local React development use `REACT_APP_TMDB_PROXY_URL` with the same URL and an allowed development origin.
4. Open the app and verify title + year search and genre/original-language browsing. In browse mode, combine a genre with a minimum **TMDB** score; rated filtering requires at least 50 votes. These scores are not IMDb ratings. The Worker sends search terms and filters to TMDB, never the user's likes.

The Worker accepts only this movie route and allowlisted filters, keeps the token server-side, and strips upstream errors. The origin allowlist is for browser CORS, not service authentication; consider an edge rate limit if the endpoint sees abuse. Run its fixture-backed checks with `node --test worker/index.test.mjs`. See the [TMDB attribution requirements](https://developer.themoviedb.org/docs/faq) and [Workers secret setup](https://developers.cloudflare.com/workers/configuration/secrets/).
