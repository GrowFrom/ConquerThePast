# ChronoBound

ChronoBound is a decision-driven historical survival and strategy game set in 450 CE.

This repository currently implements the first playable vertical slice from the master technical spec:

- fresh seeded Life creation
- difficulty and locale setup
- random plausible spawn regions
- deterministic action resolution in `src/simulation.js`
- local game API in `server.mjs`
- player-safe projection for UI rendering
- survival meters for hydration, hunger, warmth, fatigue, wounds, trust, language, and foothold
- freeform intent mapping to concrete actions
- Assess, Chronicle, and append-only event log views
- permanent death for the current Life
- local save and new-Life flow

## Run

```bash
npm run serve
```

Then visit `http://localhost:4173`.

## Test

```bash
npm test
```

## Architecture Note

The UI never mutates mechanics directly. Player actions are sent to the local game API, which
advances time, resolves deterministic and seeded random outcomes, appends events, and returns a
player-safe projection for narrative and interface rendering.
