# Config

| Consumer | Secret | Non-secret |
|---|---|---|
| Worker | `WEATHER_LATITUDE`, `WEATHER_LONGITUDE`, `WEATHER_PLACE` (`wrangler secret put`) | `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, D1 `database_id`, `DEV_SKIP_ACCESS` (just dev only) |
| `nabu` CLI | cloudflared access token | `base_url` |
| `just dev` | `WEATHER_*` in `.dev.vars` (gitignored) | `DEV_SKIP_ACCESS` |
| GitHub Actions deploy | `CLOUDFLARE_API_TOKEN` | — |
| wrangler | OAuth token | — |
| op | app authorization | — |
