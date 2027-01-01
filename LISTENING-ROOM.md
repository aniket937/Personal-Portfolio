# Tanu’s Listening Room

Run `npm.cmd run dev` from the portfolio root and open http://localhost:3000/music. The musical note on the homepage opens the same room. No additional services, credentials or packages are required.

## At the desk

- Pull the chain or press the shade or base. The room remembers lighting, mute and volume locally. Music starts only on request.
- Open a cover. Turn a page with its lower corner, a drag or the left and right arrow keys. The ribbon closes the book. Favourites has an artist index and a return to the previous spread.
- Select a printed song to play it, then select it again to pause or resume. The disc and left brass switch control the same transport. Window Seat is the initial selection. The speed lever is decorative.
- Press the right knob to mute, drag vertically to set level, use the steps revealed on focus or press the arrow keys. The sheet music toggles soft rain.
- Flip the photograph for a draft memory. The glasses open After Hours or change the reading size. Portrait uses a single page and lets you scroll to the controls.
- Escape dismisses the active detail or book and can return home. The paper Portfolio link also exits. Closing a book keeps playback running. Leaving the route releases the audio context.

## Replacing the demo collection

The twelve local previews are original instrumental samples from the supplied kit. Titles, performer aliases and notes are illustrative. Replace draft text and credits before presenting them as personal favourites.

1. Put your own audio in `public/room/music/`. The supplied MP3s use the extension `.audio` to avoid a local browser download interceptor. The bytes are unchanged. Web Audio decodes the content. Other browser-supported files can use their own extensions.
2. In `src/app/music/tracks.json`, keep the numeric ID when replacing an existing song. Update `src` relative to `public/room/`, for example `music/my-track.mp3`. Match path casing and set `title`, `artist`, `seconds` and `demo`. Optional `label` overrides the generated accessible name. Optional `memory` supplies the handwritten photograph text. Keep ID 10 for the default record.
3. Add a new track with a unique positive ID and insert that ID into the ordered `trackIds` in `src/app/music/scene.json`. Each page holds four songs. A fifth, ninth or thirteenth entry starts another page. Include an artist’s track in Favourites to add the artist to its index. A song may appear in multiple books.
4. Edit the book’s `note` in the same scene file or change the default photograph message in `src/app/music/catalogue.ts`. Rebuild after edits.

The photographs and cutouts are in `public/room/art`, effects in `public/room/fx`, and typefaces and license notices in `public/room/fonts`. The source kit and review files are under local ignored `qa/`. The shipped experience does not load the reference film.

## Checking a production build

Run `npm.cmd run check`, `npm.cmd run lint`, then `npm.cmd run build` and `npm.cmd run start -- -p 3177`. In a second terminal run `node music.test.cjs` with Chrome installed. Set `BASE_URL` for another server. Individual passes accept `journey`, `catalogue`, `faults` or `details` as an argument. Captures go to `qa/room/`. The checks for track ordering and durations use the supplied demo collection and should be updated when replacing it.
