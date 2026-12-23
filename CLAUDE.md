# Swan's Island Plant Book: rules for changing this code

This is Josh's phone app for his two Gardyn Home v3 towers. It is live at
https://hectrvictorious.github.io/Gardyn-Plant-Book/ and installed on his phone from Chrome.
`README.md` says what every part of the app does. The Gardyn project's doc
"claude/Plant Book App.md" is the running history, and the project's instructions carry the
rules about Josh, his towers and Gardyn's vocabulary. This file holds the rules about the code.

## A push to `main` is a release

`.github/workflows/site.yml` builds and publishes every push to `main`, and installed phones
take the new build the next time the app opens. There is no staging copy. So:

- Work on a branch. Merge to `main` only what the project's instructions allow without Josh's
  yes, and ask in the thread for the rest.
- Every build gets a new build stamp, so even a push that only touches a README makes his
  phone refresh once. Don't push to `main` for nothing.

## His data lives on his phone, and only there

Everything Josh logs is kept by Chrome on his phone under this site's address. Nothing here
may strand it. Never change any of these without a tested way to carry the data across:

- The site's address. That means the repository's owner and name too, letter case included
  (`Gardyn-Plant-Book`), since GitHub Pages builds the address from them.
- `id`, `scope` and `start_url` in `site/manifest.json`.
- The `pb:` prefix and the name or shape of any stored record in `src/app.js` (`store`, `KEYS`).
- The photo database `plantbook` (IndexedDB, his journal photos) and the cache
  `plantbook-photos-v1`.

When a stored shape has to change, read the old shape and convert it in place, and keep
backup files made by older versions restorable (Care → Your data → Restore from a file).
Test a restore from an old backup before publishing.

A new stored record goes in `KEYS` so backups carry it. Leave it out only when it must stay on
one device, like `nexus` (the link to his PC and its key). `TRACKED` decides which records
count as "something new to back up."

## This repository is public

No secret goes in it: no key, no token, no Tailscale address, nothing private from Josh's
notes. Keys reach the phone through a QR code or a link and stay on the phone, outside backups.

## The towers are Josh's

Never add a plant, move a plant, or change `pods`, `holds` or `moves` in `src/data.js` without
his explicit yes for that exact change. New candidates go on the Ideas tab, never on the map.
Seats are tower, row, column: `S3L` is salad row 3 left, `F10C` is fruiting row 10 center.

## His own changes to the towers (`pb:mymap`)

Since 2026.12.07a every seat has *Change this pod*: he pulls, swaps, plants and moves plants and
puts Caps on or takes them off himself. What he logs is a list of events in `pb:mymap`
(`{ v: 1, log: [...] }`), replayed over the code's map every time the app opens (`replayMine` in
`src/app.js`). Each event reads as *live* (still his change, shown with a green dot), *in the map*
(the code has caught up) or *stale* (the code moved on; the code wins).

- A change he sends with *Tell Claude* is his yes for exactly that change, and nothing more. Bring
  `pods`, `holds` and `moves` in `src/data.js` up to match it, and only it. Never edit the map to
  match a change he hasn't sent you.
- Keep the pod ids the note names. A pod he planted has an id starting `u-`: give the new entry in
  `pods` that same id, so his picks and harvest log stay with it. A plant he typed by name is filed
  under an id made from its name (`myPid`: "Lemon Verbena" is `lemon-verbena`); write its page under
  that id, with sources, like any other page.
- Once the code matches, the change reads as *in the map* on his phone and its dot goes away. Leave
  his log alone; the app never needs it cleared.
- Steps in `moves` that his change settles read as done (`doneBy`). When you catch up the map,
  remove or close those steps too.
- `mymap` is in `KEYS`, so backups carry it. Its event shapes are a stored record under the rules
  above: read old shapes, never rename them.
- The suggestions are worked out on the phone from the book (`seatFit`, `plantMerit`, `suggestFor`,
  `rankSeats`): Gardyn's light zones, headroom and Caps, which way a pod faces and leans, the salt
  rule, pairs, how a plant gives, his verdicts, the shortlist, the seed box and the cat check. When
  one of those rules changes on the map or in the book, change it there too.

## Send to The Landing (`pb:landing`)

Since 2026.12.07g a Gardyn job can go to The Landing, Josh's daily page (repository
`Hectrvictorious/the-landing`, live at https://hectrvictorious.github.io/the-landing/), as a reminder.
The code is the block headed "The Landing" in `src/app.js`.

- The two apps share one web address, so they share the phone's storage. The Plant Book reads The
  Landing's key from `tl.key` to seal each reminder the way The Landing seals its own taps. Never copy
  that key into a `pb:` record, a backup, the page or a log, and never write or clear anything at this
  address that isn't the Plant Book's own (`pb:` records, `plantbook` caches and database).
- What goes out stays exactly what The Landing's own reminder form writes: an inbox note
  `{ at, day, handled: false, kind: 'capture', text, ref: 'add/reminder', value }` in an op
  `{ id, ts, w: 'set', p: 'inbox/…', d }`, sealed in The Landing's envelope. The Landing's agent refuses
  anything else (`check_op` in its `tools/landing_sync.py`). When The Landing changes `sealGroup`,
  `aadOf`, `setKey` or `sendTo` (`site/app.js`), `addInbox` or `remsave` (`site/page.js`), or
  `check_op`, change `landSeal`, `landKey`, `landTo` and `landNote` to match, and test that `check_op`
  still allows what the Plant Book sends.
- It goes to the address The Landing reads (`landTo`). The Landing moved to a private one on December 12,
  2026 (its PR 20), and the Plant Book went on using the first until this was caught on December 22. The
  Landing stops reading the first about two weeks after the move.
- A resend keeps the op's id, so a task can never arrive twice. Keep it that way.
- `landing` is in `KEYS`, so backups carry the sent list (never the key).
- To test it, serve both sites from one local address (`/Gardyn-Plant-Book/` and `/the-landing/`),
  catch the relay's address in Playwright, and open what was posted with The Landing's own
  `landing_sync.py` and a test key.
- Each app's service worker clears only its own caches (`plantbook-…` here, `landing-…` in The
  Landing). Until The Landing's PR 5 (December 8, 2026), every Landing update deleted the Plant
  Book's offline copy and photos too. Keep both that way.

## Plant trouble (`pb:trouble`)

Since 2026.12.22a a plant that struggles or dies can be logged from its seat or from Care. The words,
checks and sources are `src/trouble.js`; the code is the two blocks headed "Plant trouble" and "The
fungus gnat guide" in `src/app.js`.

- The record is `{ v: 1, log: [...], gnat: {...} }`. An entry is `{ id, p, pod, label, at, d, st, end,
  look, stage, sy, rt, gn, ar, note, ph, looks }`: `st` is `sick`, `lost` or `ok`; `d` is the day it was
  noticed and `end` the day it was lost or recovered; `ph` holds the time stamps of its photos, which are
  ordinary journal photos under the plant (a restore gives photos new ids and keeps their time stamps).
  The ids in `signs`, `stages`, `around` and `gnat.how` are stored: add new ones, never rename or reuse
  one.
- The gnat rounds stay where they always were, `gnats` in `pb:camp`, a list of dates. `pb:trouble`'s
  `gnat` only adds which treatment, the card counts, the potato looks and earlier runs. A run more than
  two weeks past its next step is set aside and never nags.
- `pb:trdraft` holds an unsaved form while the phone has the app off screen (the camera can close it).
  It is cleared when the app comes back and is not in `KEYS`.
- It counts and never diagnoses. Say what repeats, out of how many were checked, and what to look at
  next. What killed the beans is not settled, so no page may name a cause.
- It never touches the map. An entry can sit at a seat the map shows open or gives to another plant.
- `record` in `src/trouble.js` holds losses from the project's notes. Add one only from something Josh
  said, with its date; an entry logged on the phone for the same plant, seat and week replaces it.
- An entry shared with *Ask Claude about it* is a question, not a yes to a map change.
- An app update waits while the form is open or a photo is being picked (`midway`).

## What goes on a page

- Gardyn's own words, exactly: Tank, Tank Top-off, Tank Refresh, Plant Food, HydroBoost,
  CAL-MAG, yPod, yCube, Columns, Kelby, Sprout dose, Standard dose. Never "reservoir",
  "flush" or "nutrients".
- Every plant fact names its source on the page: Gardyn's Help Center first; extension
  services and the seed seller for plants outside Gardyn's catalog; the ASPCA list for the
  cat check (careful, safe, or not listed). Look it up before writing it.
- When advice turned out wrong on his towers, say so on the page with the date. Purslane
  (November 23 and 29, 2026) is the model.
- Every plant is marked for how it gives: keeps giving, for a while, one harvest, or a
  microgreen's quick cut. His house rule is to grow what keeps giving.
- Photos are freely licensed only (Wikimedia Commons, or Flickr under Creative Commons or
  public domain), credited in `src/photos.json`, with stand-ins labeled "Shown:". Use
  `tools/photo.py`. His own journal photos stay on his phone.
- The Forbidden Shelf is history and law, never a grow guide.
- Plain words for Josh: no jargon, no unexplained abbreviations, few dashes. The look is
  premium and minimal. Nothing that reads like clip art.

## Build

```
python3 tools/build.py            # writes site/index.html and site/sw.js (both git-ignored)
python3 tools/build.py --artifact # also artifact/plant-book.html (claude.ai preview)
                                  # and artifact/plant-book-offline.html (the copy for his PC)
```

`src/body.html` is the skeleton; the build pours in `style.css`, the data files (`data.js`,
`taste.js`, `explore.js`, `forbidden.js`, `printer.js`, `supplies.js`, `harvest.js`, `cut.js`,
`trouble.js`, `photos.json`) and `app.js`. README.md has the table of what each file holds.

## Check before publishing

1. `node --check` each `src/*.js` file you touched. Check `site/sw.js` after a build instead
   of `src/sw.js`, which holds build placeholders.
2. Build, then search `site/index.html` for the new wording to prove it went in.
3. Serve `site/` (`python3 -m http.server`) and look at every screen you changed at phone
   width with Playwright. Open a screen by its link and look at the screenshot yourself.
4. If you touched anything stored, run the old-backup restore test above.

Links into the app: `#seat-S9R` a seat, `#p-borage` a plant page, `#pick` the picking round,
`#doctor` the Plant Doctor, `#forbidden` the Forbidden Shelf, `#supplies` Parts and supplies,
`#trouble` Plant trouble, `#gnats` the fungus gnat guide,
and the tab names `#towers`, `#plants`, `#salad`, `#care`, `#ideas`, `#diy` (the Greener tab).

## After publishing

1. Wait for the workflow run for your commit to finish
   (`gh api "repos/Hectrvictorious/gardyn-plant-book/actions/runs?per_page=5"`, match `head_sha`).
   A publish that adds many image files can take ten minutes or more.
2. Confirm the live page carries the new version: fetch it with a throwaway query and
   `Cache-Control: no-cache`, then search for the version. GitHub Pages sometimes reports an
   error at the end of a run even though the page is live, so check the page before retrying.
3. Add what changed, why, the version and the commit to "claude/Plant Book App.md" in the
   Gardyn project.

## Version and the one-time note

Bump `version` in `src/data.js` (the date and a letter, like `2026.11.29a`) for anything Josh
will notice. Set `NEWS` in `src/app.js` to a few plain sentences; the app shows it once as
"New in the Plant Book."

## Common jobs

- **A new map version** (with his yes): `pods` (each plant's `now` and `plan` seat), `holds`
  and `moves` in `src/data.js`.
- **Catching up his changes** (a *Tell Claude* note): the same three, matched to exactly what the
  note lists, keeping its pod ids (see "His own changes to the towers" above).
- **A new plant page**: its entry in `src/data.js` (and `src/taste.js` or `src/explore.js` as
  needed), a cut-size entry in `src/cut.js`, and a photo:
  `python3 tools/photo.py <plant-id> "File:<Commons file name>"`.
- **The QR seat tags**: `pip install segno && python3 tools/tags.py` rewrites `site/tags.html`.
- **New icon art**: give it new file names so installed apps notice the change.

## What is not in this repository

- **The PC half of Ask Muse.** It lives in the Nexus Kit on Josh's PC, shadowfax:
  `engine\plantbook.ps1`, `engine\plantbook-ask.ps1`, `engine\plantbook.json`,
  `engine\plantbook-connect.*`, `phone\plantbook.*` and two lines in `engine\phone-server.ps1`.
  A cloud thread cannot reach those files; changing them takes a thread on his computer. The
  app's side of the agreement is in `src/app.js`: `api/plantbook/ask` and `api/plantbook/ping`,
  called with the phone key, and the listener answers this site's address only.
- **The copy on his PC** (the "Plant Book App" folder) and **the claude.ai preview**. Both are
  snapshots. Refresh them when Josh asks.
