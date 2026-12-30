# From Data to Intelligence

Aniket Kailash Singanjude's interactive portfolio. Local Next.js App Router project with React, TypeScript, Zustand, React Three Fiber, Drei, Three.js, GLSL, GSAP and Geist. The local editor uses Next.js route handlers and file storage.

## Run locally

Use Node 22 or 24 and npm. In PowerShell, start in D:\Projects\portfolio\intelligence.

    npm install
    npm run dev

Open http://localhost:3000 or the address printed in the terminal. Use npm.cmd if PowerShell blocks npm.ps1. The first compilation takes longer than subsequent requests. Use a server for the App Router.

    npm run lint
    npm run check
    npm run build
    npm run start

For a clean checkout run the build before the standalone type check so Next generates its environment declarations. Use npm ci to reproduce the lockfile.

## Contact form

The form posts to /api/contact. The server sends plain text through Resend to aniketsinganjude1@gmail.com and sets Reply-To to the visitor’s address. This destination stays fixed even if the public profile email changes.

Create a sending key at https://resend.com/api-keys and put it in the project root .env.local file. Keep it out of the public folder, source control and client code.

    RESEND_API_KEY=
    RESEND_FROM=

Restart the local server after editing. With RESEND_FROM empty, onboarding@resend.dev works only when the receiving address matches the Resend account. Otherwise set RESEND_FROM to an address on a verified domain. A success message means Resend accepted the request. Check the Resend dashboard for delivery status. The local server limits attempts to three per email and ten overall per minute.

## Portfolio studio

Visit /anime directly. No public navigation links point there. The first local visit creates a random owner key in .portfolio/admin-key.txt. Open the file locally, paste the key into Sign in, and keep it private. Sign out when finished. Sessions expire after eight hours. Local sign-in replaces the previous session.

Edit the profile, availability, résumé, About card, GitHub snapshot, projects, roles, memories, skills or research. Arrows reorder entries and photos. The first photo is the cover. The GitHub grid stores colour levels separately from the yearly total. Each project needs a unique lower-case slug and can use one of five particle formations. Skills without a bundled logo use the code symbol.

Save changes writes every section together. Refresh a portfolio tab to see the saved version. Discard cancels edits. Load previous save puts the last backup in the editor for review before saving. Export JSON saves a content draft, including paths to media. Import JSON validates a draft before replacing it. Keep a separate copy of .portfolio/media for backups. Uploads are written immediately and retained after entries are removed so previous versions can still use them. Anyone with a media URL can read that file. Upload only files intended for the portfolio.

The defaults come from src/data/content.ts. Once saved, .portfolio/content.json takes precedence. The previous version lives in .portfolio/previous.json. Local editing uses a writable disk. On Vercel, connect a private Blob store with BLOB_READ_WRITE_TOKEN and set PORTFOLIO_ADMIN_KEY as a sensitive production variable. Redeploy after changing these settings. Both domains share production edits, while local drafts remain separate. Production uses the bundled defaults until the first save. Keep the entire .portfolio folder private and out of source control. Do not copy the owner key or session file into public.

## Explore

Use the wheel, arrow keys or touch swipes. Hover, focus or tap a project to reveal Know More. Select a floating photograph in Achievements to open that memory. Arrow keys or horizontal swipes change events, and the arrows below the photograph browse its album. Expand opens a zoomable preview. Escape returns one level.

## Source guide

- src/data/profile.ts contains biography, social URLs, timeline, research topics and certificate IDs. src/data/projects.ts contains the project copy, gallery slugs and detail routes.
- The public catch-all page loads the saved content and mounts one portfolio canvas. The editor has a separate page. src/components/Portfolio.tsx handles history, gestures and navigation. Content.tsx owns details and controls. Type.tsx rasterizes DOM lettering for transitions and draws the arrow. The layout and color tokens are in site.module.css.
- src/experience/Experience.tsx manages the renderer, adaptive draw range, interaction, recovery and GSAP morph timing. shaders.ts contains the original GLSL vertex and fragment shaders. state.ts contains Zustand settings and selected research and skill controls.
- src/formations/geometry.ts samples analytic surfaces and orders them by Morton key so neighboring samples have related trajectories. masks.ts samples type, portrait luminance and per-particle RGB color. sculptures.ts builds project emblems, a folded bilateral brain and a milestone ribbon. src/data/skills.ts contains 12 local Simple Icons paths from react-icons 5.6.0. See public/icons-license.txt.
- Wheel, trackpad and touch scrolling control a continuous timeline. useScroll.ts tracks the document scroll position and Scrubber.ts blends adjacent particle formations. Each interval spans 82% of the viewport height with a 450px minimum. You can pause or reverse anywhere. Buttons and arrow keys still go directly to a scene. Reduced motion skips the intro and changes formations at the midpoint. Case studies scroll independently.

## Particle physics

All formations share the same simulation. pose.ts keeps the pointer response aligned with the animated geometry during scrubbing, rotation and scanning.

The source photo is sampled once per portrait generation. The GPU stores each rest position separately from the current offset. Dust.ts measures swept strokes and alternates between two WebGL2 targets. Each simulation pass writes both XYZ displacement and velocity. dustShader.ts integrates spring, damping, curl and pointer forces with substeps of at most 1/120 second. The packed texture path stores signed 16-bit values across byte attachments if floating-point color buffers are unavailable. Reduced motion bypasses the simulation.

Run node dust.test.cjs against the running local production server (default http://127.0.0.1:3180, configurable with BASE_URL). Only the test harness reads simulation samples back to the CPU.

## Assets and content review

Home uses public/actual image to add on landing page.png with public/portrait-mask.svg. When replacing the portrait, match its framing or adjust the outline to fit the new subject. Edit the fade and framing in src/components/landing.module.css. The About card uses public/new1.jpg. Its photo and text are editable under About me.

- Set profile.instagram in src/data/profile.ts when available. Add events to src/data/achievements.ts. Each photos array contains paths in public, with the cover first. An empty array uses a typographic print. Use the certificate file ID for a Google Drive certificate.
- Set each repo in src/data/projects.ts to the full repository URL to enable View Project.
- The GitHub calendar shows the supplied profile snapshot. The colors in src/data/contributions.ts are activity levels, not daily counts. The public API does not reproduce the full screenshot. Open GitHub leads to the live profile.
- With the local server running on port 3000, run node qa/archive.cjs for Chrome visual checks, node qa/ratios.cjs for responsive layout and swipe checks, and node qa/interactions.cjs for albums, zoom, fallback and focus restoration.

The supplied résumé includes a phone number and a link to academic records. Review those and certificate sharing settings before any public release. No additional personal files are required for the local experience. Verified screenshots, repo and demo URLs for each project, optional milestone photos and a head scan would support richer future case studies. Confirm the Winter School date before release. This build follows December 2024 in the résumé, while the brief says 2025. No IEEE UPCON acceptance, review status or paper metadata is asserted. Confirm the current status separately.

Reference observations are in REFERENCE.md. No third-party reference imagery is served by the app.

## Browser tests

Install Chrome and start a production server. In a second PowerShell terminal in the project directory run

    $env:BASE_URL = 'http://localhost:3000'
    npm test
    node formations.test.cjs
    node scroll.test.cjs
    node sky.test.cjs
    node home.test.cjs

The Playwright scripts use headless Chrome, generate screenshots in qa/ and override clipboard permission in an isolated browser context. The edge suite checks reduced motion, simulated touch, direct detail URLs, missing photo, wheel scrolling, renderer persistence and WebGL fallback. A requestAnimationFrame sample measures callback cadence only. It is not GPU frame time.

## Hosting note

Keep this build local. Serverless hosting would require moving the content, media and authentication state to persistent services before deployment.

## Landing video

The home page plays public/Landing-typed.mp4 inline with synchronised keystrokes. Browsers that block sound start muted and offer a sound button. The original public/Landing.mp4 is preserved. Visitors can skip it. Reduced motion and /?intro=0 bypass playback. Run node intro.test.cjs with the local server running to check desktop and mobile playback.

## Memory archive

The /achievements archive uses the particle trophy from src/formations/trophy.ts with a Canvas fallback. The original HEIC file remains alongside a browser-compatible JPEG copy.

## Work Experience

The /work-experience section reads src/data/experience.ts. Photo paths are relative to public/Work Experience. Choose a heading to view an experience. Multiple photos get previous and next arrows. Winter School opens on me.jpeg. Run node qa/work-check.cjs with the local server on port 3000 to test manual selection and navigation.
