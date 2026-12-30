# cold-quarry

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/fenrirgochad/cold-quarry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/fenrirgochad/cold-quarry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Cold Quarry is a complete curling game on ice that remembers: every sweep and every sliding stone polishes a lane that later stones run farther and straighter along. Four quarried rocks slide, curl and hit in their own ways, against a computer skip or a friend.

![Sweeping a stone toward the house](screenshots/1-sweep.jpg)

## Run it

```sh
node serve.ts
```

Then open http://localhost:8123. The game itself is plain files under `game/`, with nothing to build and nothing loaded from the network.

## How it plays

- **Aim** with the mouse or the up and down arrows; call the weight with the wheel or W and S; right-click, Q or E sets the curl.
- **Throw** by holding the mouse or Space and letting go when the white bar meets the weight you called.
- **Sweep** by holding again while the stone slides. Brush above or below it to bend the line that way.
- **Rocks**: granite is honest, basalt hits hard and straight, slate bends most, soapstone sticks where it lands.

## Where things are

`physics.js` moves the stones, `ice-memory.js` keeps the polish, `rules.js` scores an end, `skip-ai.js` plans the computer's shots by rehearsing them on the same physics, and `match.js` runs the turns. `tools/` holds the play-test, the match simulations and the screenshot taker.

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
