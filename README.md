# Minecraft portfolio

I've been obsessed with Minecraft as of late, so I decided to rebuild my actual home in Minecraft and turn it into a portfolio.

The same world opens at `/` and `/minecraft`. The back links and résumé link lead to [the main portfolio](https://russel.is-a.dev).

Live site: [mineccraft-portfolio.vercel.app](https://mineccraft-portfolio.vercel.app).

## Development

Requires Node.js 20 or later.

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run preview
```

No environment variables or API credentials are required.

## Exploring

- On phones and tablets, swipe up to follow the guided tour. With a keyboard, Page Up and Page Down move between chapters.
- On desktop, click the scene to capture the mouse. Use WASD to move, Space to jump, hold Q to sprint, hold Shift to crouch, and use V to change camera views. Esc releases the mouse. Face the koi pond and press F to feed the fish.
- Choose **Fullscreen Ctrl sprint** in a browser that supports Keyboard Lock to sprint with Ctrl+W. Press Esc to leave fullscreen.
- In the Wall of Interests alcove, click the guitar strings to play them. Click the football or press K from nearby to kick it. Press B or use **Reset ball** to bring it back.
- Click a sleeve or press 1–4 to play a record. Click the turntable to play the selected record, or press R for the next one. The music gets quieter as you walk away and keeps playing while you explore. The four records load from the MP3 filenames in [records.js](minecraft/data/records.js).
- At the journal lectern, click the page arrows or use `[` and `]` to flip. **Read post** opens the full article.
- The speaker button toggles footsteps on snow, stone, and wood.
- Choose **Read portfolio** on desktop or **Read an accessible version** for the complete text portfolio. Reduced-motion visitors start in this view. If the 3D world stalls, the loading screen lets you retry or open the text portfolio.

## Source and deployment

`minecraft/` contains the original scene, model, fonts, textures, model generation scripts, and build guides. Company logos needed by the experience live in `public/Techstack/`. The Monocraft font license is included in `minecraft/assets/fonts/OFL.txt`.

Vercel builds this Vite project with `npm run build` and publishes `dist/`. `vercel.json` keeps the `/minecraft` entry point working on direct visits and reloads. Pushes to `main` deploy through the connected GitHub repository.

The build also emits `404.html`, which Vercel serves with HTTP 404 for missing paths. It uses the same 3D house with a Minecraft error sign, a way back to the world, and a static landscape for reduced motion or devices without WebGL.

The sky follows Bengaluru time using [Astronomy Engine](https://github.com/cosinekitty/astronomy). The in-game stars use rounded positions and magnitudes from [HYG v4.0 by David Nash / Astronomy Nexus](https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v40.csv.gz), adapted under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
