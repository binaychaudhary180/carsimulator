# OpenRoad Drive

A procedural 3D free-roam driving sandbox built with Three.js and Vite. The city, car and optional engine sound are generated locally. No external assets or API keys are required.

## Run locally

Install Node.js 22.12 or newer, then open a terminal in this folder.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually http://localhost:5173/ .

For a production build and local preview:

```sh
npm run build
npm run preview
```

The static site is generated in `dist/`.

## Controls

| Action | Input |
| --- | --- |
| Accelerate | W or Up |
| Brake / reverse | S or Down |
| Steer | A / D or Left / Right |
| Handbrake | Space |
| Switch camera | C |
| Reset vehicle | R |
| Pause / resume | Escape |

Touch devices and narrow screens show hold-to-drive buttons. Tap the camera label to switch views. Use the pause menu to reset or return to the main menu.

## Deploy to Vercel

Import the project into Vercel and select the Vite preset. Set the install command to `npm install`, build command to `npm run build`, and output directory to `dist`. Deploy and open the generated URL. Other static hosts can serve the contents of `dist/` after building.

## Manual testing checklist

- Start a session, accelerate, steer, brake and reverse.
- Hold Space while turning and check the handbrake indicator.
- Switch cameras, reset, pause, resume and return to the main menu.
- Drive into a building or the map edge and check recovery.
- Change sound and graphics quality, reload, and check that preferences persist.
- On a touch device, hold multiple controls and release them.
- Check the minimap, distance and speed as you drive.
- Try a browser with WebGL disabled and check the error screen.
