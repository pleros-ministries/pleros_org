# Discipleship foundations videos on Cloudflare (27 December 2026)

The ten videos moved from Google Drive to Cloudflare R2 (user), so quality follows the connection and the app can tell how far someone has watched. Stream was considered: it's a paid add-on, and R2 has no charge for watching.

- **Where:** bucket `ppc-tracks`, served at `https://media.pleros.org/videos/discipleship-foundations/<id>/`: `master.m3u8`, `cover.jpg`, and `360`, `540`, `720` and `1080`, each an `index.m3u8` and one `video.mp4`.
- **Making one:** `scripts/encode-video.sh in.mp4 out/<id>`, for portrait videos.
- **Uploading:** `cf r2 objects put <key> --bucket-name ppc-tracks --file <path> --content-type <type>`; playlists are `application/vnd.apple.mpegurl`. Upload `master.m3u8` last. Files can be cached, so a changed video goes in a new folder.
- **Reading from the app:** the bucket's CORS rule lets `pleros.org`, `www.pleros.org` and localhost 3001/3002 read. A new site address needs adding there, or hls.js can't play.
- **Playing:** `components/media/adaptive-video.tsx` (the light build of hls.js, starting at the smallest size; older iPhones play the playlist themselves).
- **The originals** stay in Google Drive.
