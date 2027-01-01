# The Last Change

A hockey coaching game. Everyone's a great coach afterwards.

**Play it:** https://zanierm.github.io/hindsight-on-ice/

You take over an NHL bench on opening night, or on 29 December with the season half gone. You move the magnets, pick the tactics and watch the game on a coach's whiteboard, with your side as Os and theirs as Xs. All 32 clubs play their whole schedule in the same engine as you, and then there are the playoffs.

As general manager you can trade, draft, negotiate contracts and carry on into the next season. Visit the desk for letters, dressing-room promises and Nish’s replays with the assistant in charge.

## It's private

The squads, statistics and schedule are for personal use only, so they're locked in `data/locked.bin` and the game asks for a password once.

## Playing without a connection

Do this once, while you're online.

- **iPhone:** open the game in Safari and get through the gate. Tap Share, then Add to Home Screen, and open it from the icon. The Home Screen version keeps its own save, so start your season there.
- **Anything else:** open the game in the browser and get through the gate.

When the front page says "Works in airplane mode", it's ready.

To move a season from one place to another, tap Copy beside it on the front page. On the other side, tap "Open a saved copy".

## Changing it

It's plain JavaScript modules with nothing to install or bundle. Serve the folder with any web server and open it. After a change, run `node tools/build.mjs` so that phones fetch the new version.

| File | What's in it |
| --- | --- |
| `js/rink.js` | The game itself: ten skaters, two goalies and a puck, four times a second |
| `js/board.js`, `js/match.js` | The whiteboard, and everything round it during a game |
| `js/season.js`, `js/league.js` | Schedule, line-ups, injuries, tiredness, tables and playoffs |
| `js/pages.js`, `js/app.js` | The screens |
| `js/save.js`, `js/home.js`, `sw.js` | Saving, the gate, and the copy kept on the device |
| `tools/lock.mjs` | Locks a new set of squads |

## Thanks

- Statistics, squads and schedule: [Puck Nightly](https://pucknightly.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), turned into ratings here. Contracts: HockeySkytte's nhl_contracts (CC0).
- Club marks from the [NHL team directory](https://www.nhl.com/info/teams/) belong to the NHL and its respective clubs.
- Type: Barlow and Barlow Condensed (`font/OFL.txt`), Permanent Marker (`font/APACHE.txt`).

It isn't connected to the NHL or any club or player.
