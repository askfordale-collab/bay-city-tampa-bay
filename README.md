# Bay City: Tampa Bay

An open-world nightlife life-sim that runs in the browser. Plain static files, no build step.

| Path | What it is |
| --- | --- |
| `index.html` | The whole game (three.js is loaded from the jsDelivr CDN) |
| `music/` | The 9 soundtrack MP3s, streamed when a song plays |
| `models/`, `textures/`, `hdri/` | Optional real assets — see `assets/README.md` |
| `assets/manifest.json` | Lists which asset files go in which slot |
| `render.yaml` | Render Blueprint for a free static site |

## Put it online with Render

1. Create a GitHub repo and upload everything in this folder to it (drag the files into GitHub's "Add file → Upload files" page; each file must be under 25 MB there, and all of these are).
2. In Render: **New → Static Site**, connect the repo, set **Build command** to `echo "no build"` and **Publish directory** to `.`, then **Create Static Site**. (Or **New → Blueprint** and Render reads `render.yaml`.)
3. After a later change to the repo (a new model, texture or HDRI), redeploy the site: on its Render page click **Manual Deploy → Deploy latest commit**, or ask Claude to redeploy it.

Render's free plan includes a limited amount of outbound bandwidth each month. The page itself is about 1 MB; each song is 2.5–6 MB and only downloads when it plays; real assets add their own size.

## Try it on your computer

Opening `index.html` by double-clicking won't load the music or assets (browsers block that for local files). From this folder run `python3 -m http.server 8000` and open http://localhost:8000.
