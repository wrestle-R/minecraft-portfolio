# Minecraft portfolio

Russel Daniel Paul’s standalone Minecraft portfolio, copied from the Minecraft experience in [Portfolio](https://github.com/wrestle-R/Portfolio).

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

- Scroll or swipe to follow the guided tour. With the scene focused, use Page Up and Page Down to jump between chapters, and Home and End to reach either end. Press WASD or an arrow key to start exploring and capture the mouse. If the browser blocks capture, drag to look around.
- On desktop, choose **Explore freely** to capture the mouse. Walk with WASD, look with the mouse, and press Space to jump. Hold Space to keep jumping, Ctrl to sprint, or Shift to crouch. At the koi pond, jump onto the stone rim and face the water. Press F to toss breadcrumbs. Press V to switch camera views and + or - to adjust mouse sensitivity. Escape returns to the tour.
- Look for project frames and experience lecterns along the hall. The last stop has a link to contact details and tools.
- The speaker button toggles footsteps on snow, stone, and wood.
- Choose **Read an accessible version** for the complete text portfolio. Reduced-motion visitors start in this view, and it also appears when 3D cannot load.

## Source and deployment

`minecraft/` contains the original scene, model, fonts, textures, model generation scripts, and build guides. Company logos needed by the experience live in `public/Techstack/`. The Monocraft font license is included in `minecraft/assets/fonts/OFL.txt`.

Vercel builds this Vite project with `npm run build` and publishes `dist/`. `vercel.json` keeps the `/minecraft` entry point working on direct visits and reloads. Pushes to `main` deploy through the connected GitHub repository.

The build also emits `404.html`, which Vercel serves with HTTP 404 for missing paths. It uses the same 3D house with a Minecraft error sign, a way back to the world, and a static landscape for reduced motion or devices without WebGL.

The sky follows Bengaluru time using [Astronomy Engine](https://github.com/cosinekitty/astronomy). The in-game stars use rounded positions and magnitudes from [HYG v4.0 by David Nash / Astronomy Nexus](https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v40.csv.gz), adapted under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
