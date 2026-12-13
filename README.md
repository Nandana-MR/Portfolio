# Nandana M R — Portfolio

Cinematic, interactive portfolio. Vite + React + TypeScript + Tailwind v4, GSAP/ScrollTrigger, Framer Motion, Lenis, and a real 3D robot built with React Three Fiber.

## Run (Windows PowerShell)
Open the folder that contains `package.json`, then:

    npm.cmd install
    npm.cmd run dev

Build for production: `npm.cmd run build`.

## Palette
Midnight Navy `#080D18` (backgrounds), Dark Slate `#263448` (cards, borders, layered surfaces), Soft White `#F0F1F7` (headings and key text), Muted Blue Grey `#9AA8B8` (secondary text, fine detail) and Ice Blue `#79C8F0` (buttons, highlights, focus, animation accents). Tokens are at the top of `src/styles/app.css`; the robot's accents and the loader fluid use the same values.

## Loading scene
`src/components/LiquidEther.tsx` is a small fluid simulation in navy and ice blue (cursor-driven flow, auto demo, click bursts), used as the loader background. It is my own implementation in the spirit of the Liquid Ether reference and does not need WebGL. `Loader.tsx` shows the N, M and R of the monogram as real tasks finish (fonts, page and key images, the 3D robot chunk) and lifts when all are done (never later than 6 s).

## Cursor
`src/components/Cursor.tsx`: a precise dot plus a trailing ring with a gentle magnetic pull toward links and buttons. States: link, button, project card, robot, drawing surface (`data-cursor-state`), with optional labels (`data-cursor-label`). Off on touch and with reduced motion.

## The Creative Room
`src/components/sections/CreativeRoom.tsx`: a door that opens as you arrive, a framed drawing canvas (brushes, four inks, eraser, undo, redo, clear, save as PNG, touch support) and four objects: a yarn thread (crochet and handmade crafts), playable sound waves (singing and music; sound is off until you switch it on), a recipe pot (cooking) and a page-turning book (reading).

## The robot
`src/components/scene/RobotScene.tsx` builds the character from real geometry: ceramic clearcoat body, glossy black face screen, marigold glowing eyes, arms and legs, studio lighting, reflections and soft contact shadows. The face is a canvas texture drawn by `src/lib/robotFace.ts`, which blends between moods: happy, curious, excited, shy, thinking, sleepy, surprised, sad and wave.

It follows the cursor, greets on load, blinks, looks around when idle, hops on click, reacts to scroll (camera dolly, look-up, goodbye wave) and to the cursor approaching or leaving. A second robot in the contact section reacts to the form through the window events `robot:mood`, `robot:cheer` and `robot:wave`.

If WebGL is unavailable or reduced motion is on, the page falls back to the flat SVG robot (`Robot.tsx`). 3D code is lazy-loaded in its own chunk and pauses when off-screen.

## Projects
A scroll-driven CSS 3D coverflow (`Projects.tsx`): AIKA, DREVA, CRAVecADE, WAYLEAVE. On mobile or reduced motion it becomes a plain vertical list.

## Content
Certificates link only to the shared Drive folder (no images). Edit text in `src/data/content.ts`.

The hero robot now walks toward the cursor within its stage, turns toward its direction of travel, looks curious when you hover links, and has a playful mood.
