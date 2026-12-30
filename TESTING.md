# Local validation

Windows, Node 24, npm 11, installed Chrome via Playwright. Production build with Next.js 16 and webpack. The server was bound to loopback only.

## Results

- Production build, TypeScript and ESLint passed. The production walkthrough and controls test exited successfully. The edge-case suite passed against the local development server.
- Checked first load, skipping and returning, portrait assembly, gallery and four projects, CropIQ verification, separated repositories, back and forward, About, research selection, milestones, trophy, skill selection, copy confirmation, return home, and resize.
- Exercised all four direct case-study URLs and scrolled to the last control. Verified synthetic touch swipe, keyboard navigation, rapid wheel input, interrupted navigation and persistence of the canvas DOM node.
- Tested missing portrait (particle name), unavailable WebGL2 (HTML/CSS fallback), simulated context loss and restoration, and reduced motion. Browser screenshot sets in qa/ cover 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 390 × 844 and 360 × 800. These local captures are excluded from the source archive.
- Desktop starts with 28,000 of 32,000 available samples. Mobile starts at 10,500. The runtime adjusts draw range and can lower pixel ratio. Before the spacing revision, one 1440 × 900 headless Chrome contact-scene sample recorded 346 animation callbacks over 2,402 ms. This only measures browser callback scheduling. No target GPU or physical phone was benchmarked and sustained 60 FPS is unverified.
- The installed React Three Fiber version uses THREE.Clock internally. Chrome reports the upstream deprecation warning. The application does not instantiate that clock. npm also marked the installed ESLint 9 line deprecated. No application lint warnings remain.

## Limits

The portrait is a depth approximation. Sensor scans, detections, repository paths, brain regions and the milestone spiral are illustrative. WebGL2 is needed to see those visualizations. No external project demos, source links or screenshots were supplied. External profile, academic record and certificate availability was not tested. See README.md before any publication.

Run npm test with BASE_URL set to your running server. The scripts use Chrome's headless mode. The clipboard test writes the portfolio email to the isolated test browser clipboard.

Portrait revision — Chrome captures at 1366 × 768 and 390 × 844 covered the earlier portrait design. The five-second clock starts when the particle buffers are ready, after assets load. A visible frame may follow the deadline by a refresh interval.


## Persistent particle simulation

The updated production build, lint and type check passed. The portrait test exercised idle motion, a slow forehead pass, horizontal and vertical strokes, rapid circles, repeated disturbances, pointer exit, stationary hover, and touch interaction. Inspected captures of scattering and recovery. A separate mobile run checked forced packed state storage and reduced motion. The reduced-motion portrait stayed pixel-identical after the sweep.

One 1366 × 768 Chrome run sampled the first 28,000 GPU offsets. The number displaced more than 0.055 local units in 3D was 576 at idle, 736 after a slow horizontal pass and 3,674 after the fast pass. Following repeated strokes it fell from 9,044 to 831 and then 591 at the settled sample. Idle drift continues. Results vary with timing. The browser delivered 318 animation callbacks over roughly 2.2 seconds at idle. This does not verify display FPS on any specific GPU.
The eight-second intro supersedes the earlier five-second timing. Production Playwright checks measured 8.009 s on desktop load and 8.011 s on mobile refresh. Skip and reduced motion passed. Run node intro.test.cjs with the local server running on port 3180.

## Continuous scrolling
Run node scroll.test.cjs with BASE_URL set to the local server URL. Chrome with SwiftShader passed at 1366×768 and touch emulation at 390×844. A 120px wheel input stayed on Home, the intermediate position held while paused, and reverse scrolling returned from Work. The test also checks gallery navigation, arrow keys, browser Back, a Journey milestone and partial touch scrolling. Touch was emulated, not measured on a physical phone.

## Shared particle simulation

Run node formations.test.cjs with BASE_URL set to the local server. The test reads the XYZ offsets from a sample of 28,000 simulation points on desktop Chrome with SwiftShader. For Selected Work, all four gallery projects, Research, Journey, Skills and Contact, a horizontal sweep moved thousands of samples beyond 0.055 local units. At the recovery check after 2.4 seconds none remained over that threshold. This measures displacement in the simulation, including hidden points, and does not measure GPU throughput.

The same test exercises all eight topic controls, brain rotation and reset, skill changes, contact validation and keyboard editing, and captures mobile screenshots. Mail delivery depends on a configured email app and is not tested.

## Photographic Home

Run node home.test.cjs with BASE_URL set to the local server origin. Checked the photo, six labels, desktop, tablet, phone and the transition to Work and back. The intro timing check passed on desktop load and phone refresh, with skip and reduced motion. Older portrait simulation measurements apply to the particle portrait now retained in About.

## Name animation
The Home test checks the 1.3 second staggered word entrance, 3.3 second glitch duration, a light system setting and a legacy saved light preference. Chrome screenshots at 420, 1760 and 3350 milliseconds show the fade, post-entry slices and settled silver and charcoal lettering. Reduced motion skips both effects.
