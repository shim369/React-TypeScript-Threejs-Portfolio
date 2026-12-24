# From Tokyo, back to Tokyo

**English** | [日本語](README.ja.md)

The portfolio of Shinpei Ohtani, a web and system engineer, told as a 3D road trip. Scroll to drive an old blue van across the desert from Tokyo to Bangkok, Okinawa, Osaka and back to Tokyo. Every job along the way adds a piece of luggage to the roof.

**Live site: https://react-typescript-threejs-portfolio.vercel.app**

![The blue van setting off across the desert at sunset](docs/hero.jpg)

## Screenshots

| Osaka, by moonlight | The end of the road, at dawn |
| --- | --- |
| ![The van passing giant OSAKA letters and a castle at night](docs/osaka.jpg) | ![The van at dawn with a full load of luggage](docs/next.jpg) |

| Loading screen | Mobile |
| --- | --- |
| <img src="docs/loading.jpg" alt="A van lighting up city names along a dark road" width="560"> | <img src="docs/mobile.jpg" alt="The opening scene on a phone" width="220"> |

## Features

- **Scroll to drive.** Vertical scrolling and sideways trackpad swipes both move the van. The route buttons jump straight to a city.
- **Sunset to dawn.** The sky, moon and light change over the journey.
- **Procedural desert.** The dunes, sand ripples, stars and moon are drawn with GLSL shaders, and the cities are built in code. The van is the only 3D model file.
- **Loading screen.** The van's headlights light up each city as the scene loads.
- **Reduced motion.** Animations are cut back for visitors who ask their system for less motion.

## Built with

| | |
| --- | --- |
| UI | React 19, TypeScript 7 |
| 3D | three.js 0.188, GLSL |
| Animation | GSAP 3 with ScrollTrigger |
| Build and hosting | Vite 8, Vercel |

## Getting started

You need Node.js 22.12 or later. No environment variables are required.

```bash
git clone https://github.com/shim369/React-TypeScript-Threejs-Portfolio.git
cd React-TypeScript-Threejs-Portfolio
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build to `dist` |
| `npm run preview` | Serve the production build locally |

Pushing to `main` deploys the site to Vercel.

## Project structure

```
src/
├── journey.ts      Cities and jobs. Edit the job history here
├── App.tsx         Page layout, scrolling and the opening sequence
├── Departure.tsx   Loading screen
└── scene/
    ├── world.ts      Camera, lights and rendering
    ├── van.ts        Van, headlights and luggage
    ├── ground.ts     Sky and sand shaders
    ├── terrain.ts    Dune shape, shared by GLSL and TypeScript
    ├── landmarks.ts  Cities and their giant name signs
    └── daylight.ts   Colours from sunset to dawn
```

## Credits

The van is based on ["(FREE) Żuk 3D model"](https://sketchfab.com/3d-models/free-zuk-3d-model-bb4OJb5V4L0hgYjM3vtGvPB7ZMt) by [Karol Miklas](https://sketchfab.com/karolmiklas), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
