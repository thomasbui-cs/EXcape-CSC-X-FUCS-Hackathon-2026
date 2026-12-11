# CSC-X-FUCS-Hackathon-2026

[Technical specification is below](#tech-stack)

## Inspiration
**MAP** is used to illustrate the things which can't be seen by the eyes. So let's map something that's also invisible: **MEMORY**.

Breakups have a strange way of redrawing a city. A café becomes _that_ café. A street becomes a detour. A perfectly innocent park suddenly has emotional baggage. More than 1 out of 2 adults showed a relatively high willingness to avoid passing the places of recent relationships (Apostolou et al., 2025). 

Most maps show you where to go, **EXcape is the one that shows you where NOT to**.


## What it does
EXcape turns your past relationship into an **emotional cooling-down map**. Users choose photos to read (before deleting them for good), and EXcape reads their location and date metadata to identify places connected to shared memories _(The photos never leave your device, just the metadata, privacy ensured)_. 

When users enter a starting point and a destination, EXcape can suggest a route that avoids emotionally intense areas rather than simply choosing the shortest path. However, avoiding forever would be no good, each zone also has a cooling period: over time, red areas gradually become orange, yellow and eventually icy blue. Each place cools over time, and the more photos around that place, the slower it cools. The map also offer a well-being check, with music to celebrate your moving on or soothing the still-souring feelings.

**Sometimes six extra minutes is cheaper than one unnecessary existential crisis**.

(EXcape also has feature for brave spirits who can heal _after 30 mins_, just one tap on "I've moved on")


## How we built it
EXcape is a **React + Vite + Tailwind CSS** app that runs entirely in the browser. There is no backend server.

The interactive map uses **Leaflet** to display memory heat zones, markers, pop-ups and routes. Place searches go straight from the browser to **Nominatim**, OpenStreetMap's geocoder, and walking routes come from the **Valhalla** router, which can route around the memory zones. Requests to these free public services are queued about one per second and cached, so the app stays within their usage limits.

Going serverless keeps deployment simple: the whole app is a static site that any static host can serve, and a **Docker** setup is included for running it anywhere. It also fits the privacy promise. With no server of our own, the photos and their metadata stay on the device. The only things sent out are search text and route requests (start, destination and the areas to avoid) to the public map services.

In other words, the browser handles both the heartbreak and the directions, and your photos never need to touch a server.


## Challenges we ran into
The map looked simple from the outside, but getting it to behave properly was one of the hardest parts of EXcape. Accurately positioning the heat overlay meant defining the centre of each memory cluster, then making sure the heat, icons, labels and pop-ups all scaled and stayed aligned as users zoomed in and out.

That became especially tricky because the map contains several visual layers stacked on top of each other. With heat blurs, markers, numbers, pop-ups and route elements all moving independently, understanding which layer sat where, and changing that depth without breaking something else. It took a lot of trial and error.

## Accomplishments that we're proud of
We’re especially proud that EXcape found a useful part of photos without needing the photos themselves. 

Relationships are personal, so a server peeking at intimate memories would create a privacy problem. Instead, it focuses on the hidden metadata already attached to photos, especially location and time, to build the memory map. Those labels are read in the browser and turned into heat on the spot.

That means the system can understand where memories happened without stalking who is in the photo, what they are doing, or what the photo contains. It keeps the core experience relevant while minimising unnecessary personal data. **A good use of data should extract the insight, not the privacy concern**.


## What we learned
EXcape taught us that a hackathon project does not necessarily need the most complicated technology. It needs a **clear idea, a convincing interaction and ruthless prioritisation**. We learned to repeatedly ask whether a feature made the core experience better or merely made the feature list longer. That pushed us to focus on one memorable journey rather than building an entire wellbeing platform in 30-something hours. We also learned how much product design depends on small choices: colours had to communicate heat instantly, routing options had to make sense without explanation, and humour needed to support rather than distract from the experience. 

Most importantly, we learned that the theme MAP could be literally interpreted but still insightful. **When you put human first, maps do not only show where things are, they can show what places mean**.


## What's next for EXcape
EXcape may sound like a breakup-navigation joke, but its longer-term potential is broader: **helping people gradually reclaim places that have become emotionally difficult**. Instead of encouraging permanent avoidance, future versions could expand the “reclaim” mode that suggests tips to recover post-relationship or even connect with counselling services, turning old memory zones into new experiences.


The same underlying idea could also **scale beyond breakups**. People may want to temporarily avoid places associated with grief, conflict, stressful life events, or other difficult memories. With privacy-first local processing, personalised cooling rates, and wellbeing features, EXcape could evolve into a playful but meaningful tool for navigating emotionally significant spaces.


Our goal is simple: **not to shrink someone’s world, but to help them feel comfortable expanding it again**.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, Leaflet maps. Runs entirely in the browser; there is no backend.
- **APIs:** Valhalla for walking routes; Nominatim for place search. Both are called directly from the browser (`frontend/src/lib/mapServices.js`), with requests queued about one per second and cached.

## Run locally

Use Node.js 24:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. No API key is needed. To use your own Valhalla server instead of the free public demo, set `VITE_VALHALLA_URL` in `frontend/.env`.

## Deploy with Docker

From the repository root:

```bash
cp .env.example .env
docker compose up -d --build
```

Optionally set `VITE_VALHALLA_URL` in `.env` first. Rebuild after changing it because it is embedded in the frontend build.

Because the app is a static site, it can also be deployed to any static host (Netlify, Vercel): build command `npm run build`, base directory `frontend`, publish directory `frontend/dist`.

## Deploy to GitHub Pages

`.github/workflows/deploy-pages.yml` builds and publishes the site on every push to `main`. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The site is then served at `https://<user>.github.io/<repo-name>/`.

The included frontend container uses Vite preview for demos. For production, serve `frontend/dist` through a static web server or static hosting.
