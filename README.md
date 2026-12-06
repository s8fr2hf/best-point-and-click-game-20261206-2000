# best-point-and-click-game-20261206-2000

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/s8fr2hf/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/s8fr2hf/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Keeper's Last Light** — a point-and-click adventure for the make.fun bounty. Mara, keeper of a lighthouse gone dark, must find oil, a flame, and the crank that turns the great lamp — before dawn. Three painted scenes, a cat who remembers what you did, inventory puzzles solved from the story, and a win state when the beam turns again.

## The game

The lamp is out. Walk the cottage, the stair landing and the lamp room: take the oil can and the storm matches, find the brass key, talk to Pip the cat, wind the clockwork — oil first, then flame, then wind, the logbook says so. Click a glowing spot to walk over and use it; hold up an inventory item and click the world to use it there.

## Controls

| Key / mouse | Does what |
|---|---|
| Click a glowing spot | Walk over and use it |
| Click empty floor | Walk there |
| Click an inventory item, then the world | Use the item there |
| Tab | Hop between hotspots |
| Enter / Space | Use the highlighted spot / advance dialogue |
| 1–4 | Hold up an inventory item |
| Esc | Put the item down |
| H | Help |
| M | Sound on / off |
| R | Play again after the win |

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

No build step, no network requests, no libraries — plain static files under `game/`, all art painted on canvas at run time and all sound synthesised with WebAudio. Screenshot scenes are deterministic: open `?shot=start|play|end&seed=1` to see the cottage, the lamp room mid-puzzle, or the lit lamp at dawn.

---

<sub>Entered on [make.fun](https://make.fun/?ref=hwnj64tj&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
