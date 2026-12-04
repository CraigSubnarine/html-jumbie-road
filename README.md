# Jumbie Road

A roguelike deckbuilder steeped in Caribbean folklore. You are the Moko Jumbie, the stilt-walking spirit of Carnival, walking a village road from dusk to J'ouvert morning. Build a deck of cards on the way, read what each jumbie will do next, and beat the Soucouyant before dawn.

Play it: https://craigsubnarine.github.io/html-jumbie-road/

**Status:** v1, 2026-12-04. Act 1 (The Village Road) is complete and endless (Walk another night). The look is a first pass, kept on purpose until the game has been played. The design calls and next steps are in `../jumbie-road-plan.md`.

## How to play

- Pick a path up the map: fights, strong jumbies (elites), folk tales (?), Tantie's Porch (rest or upgrade a card), the Parlour (shop) and a treasure chest halfway. The Soucouyant waits at the top.
- Each turn you get 3 **Beats** to spend on cards. Tap a card to read it, then tap a jumbie (or the card again) to play it.
- The bubble over each jumbie shows what it will do on its turn. **Guard** blocks damage until your next turn.
- **Rhythm:** your 3rd card in a turn, and every card after it, triggers that card's Rhythm bonus. Each card rings the next steelpan note.
- **Salt:** Salted jumbies take 50% more damage. The Soucouyant takes double.
- Keyboard: number keys pick a card, Enter plays it, arrow keys aim, E ends the turn, Esc pauses.

## Replay hooks

- Seeded runs: a new map, encounters and card offers every run, with fair randomness ("marble bags", rarity rolled first, a rare chance that creeps up).
- Choices after every fight (pick 1 of 3 cards or skip), a shop, card removal, upgrades and 12 charms.
- Endless: beat the boss and Walk another night, harder each time, with a rising score multiplier.
- A score, the best run, and two leaderboards: best run and the **Daily road** (the same seed for everyone each day, UTC).
- A loss tells you how close you were. The run saves at every map step, so it's easy to stop and come back.

## Run it locally

Serve the folder over http (the `gamedev` preview at http://localhost:8765/html-jumbie-road/, or `node tools/server.js`-style any static server) and open `index.html`.

- `node tools/check.js [runs]`: tests the rules in Node (seeds, map, damage, cards, enemies, events, shop, rewards), then plays a greedy bot through many seeded runs. The balance check wants the bot to beat the boss 25-65% of the time (53% at v1).
- `node tools/playtest.js`: headless Chromium with real taps on a phone (a whole run to dawn, saves, losing), keys on a desktop, a sideways phone, and the account screens. Screenshots go to `playtest-output/` (git-ignored). Needs `NODE_PATH` set to the cached playwright-core (see `../CLAUDE.md`).

## Files

| File | What |
|---|---|
| `js/data.js` | All content and tuning: hero, cards, powers, charms, enemies, the act, events, rewards, prices, score. |
| `js/rules.js` | Pure rules (no DOM): seeded RNG, bags, the map, combat, rewards, shop, events. The run is plain JSON. |
| `js/art.js` | SVG art behind keys (`ART.douen`, `ICON.salt`...), so painted art can replace any of it. |
| `js/ui.js` | Screens, input, effects, sound, saves, accounts. |
| `js/arcade.js` | The shared Arcade accounts file (same in every game). |

## Lessons

- A card game needs no engine: real DOM cards give crisp text on phones, and CSS does the animation. The rules log events (`hit`, `status`, `die`...) and the UI replays them as effects after each redraw.
- Keeping the rules pure made a balance bot cheap: the first enemy numbers let the bot win 98%, and three tuning passes brought it to about half.
- Statuses on the player must count down at the end of the round they matter in, or the damage shown in an intent bubble is wrong.
