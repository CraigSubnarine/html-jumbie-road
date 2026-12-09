# Jumbie Road

A roguelike deckbuilder steeped in Caribbean folklore. You are the Moko Jumbie, the stilt-walking spirit of Carnival, walking a village road from dusk to J'ouvert morning. Build a deck of cards on the way, read what each jumbie will do next, and beat the Soucouyant before dawn.

Play it: https://craigsubnarine.github.io/html-jumbie-road/

**Status:** v1.1, 2026-12-08. Act 1 (The Village Road) is complete and endless (Walk another night). v1.1 is the readability pass after Craig's first play: a brighter scene, colour fighters, cream cards with game-icons pictures, drag-to-play, sparks and real hit sounds. A follow-up the same day: the floor and score text got a dark backing (it sat on the moon), the card help strip grows on taller phones so keyword lines aren't cut off, and fight-start banners and boss speech no longer hide the intent bubbles or the YOU tag. 2026-12-09, Craig's layout notes: the help strip under the fighters is gone. Tapping a jumbie, a card or a charm opens a bubble right next to it, and first-time tips pop up once. The row over the hand is compact: the Beats orb with the Rhythm pips on its rim, a face-down draw pile and a face-up discard pile (tap either to see its cards), and End turn. Also short card text: cards, charms and jumbie intents read as a verb and a number ("Deal 6", "Guard 5"), one effect per line, with keywords as coloured chips that match the badges on the fighters. Then the story for Act 1 (story in `../jumbie-road-story.md`): characters talk in a box with a framed portrait (the hero on the left, everyone else on the right; tap to finish a line or go on, Skip to end it). A first run opens with Anansi telling why the night matters. Bosses and strong jumbies have a scene the first time you meet them, the Soucouyant drops a page of the Devil's Book when beaten, Anansi greets the dawn, and folk tales open with whoever you meet talking. Each night opens with an act card. The **Folklore Book** on the main menu collects a page for every jumbie and folk tale you meet (15), crediting the islands each story comes from. The portrait frames are blank until Craig's art. Then build step 2: the Soucouyant's skin stays on the road when she sheds it (a second target: Salted, it shrivels and burns her instead of creeping back to heal her; torn up, she catches fire), and the second hero, the **Midnight Robber** (unlocked by beating the Soucouyant; Boast builds up and pays out on his next attack for double damage and Shaken on every jumbie; killing blows rob 5 gold; his own 19 cards and 4 charms, sharing the rest). New runs open a Choose your mas screen once he's unlocked, and he turns up as a folk tale when you play the Moko Jumbie. Then build step 3 (2026-12-09): **two bosses per chapter, and Chapter 2.** Each run picks Chapter 1's boss, the Soucouyant or the new **Three-Foot Horse** (with the Whooping Boy riding it; at half health the boy falls off and fights on), and the map shows its picture at the top. Beating it brings **Midnight** (a full heal), then **Chapter 2, The High Woods and the River**, on a darker forest-and-river sky: Calling Douens (they add a useless Called card), Hupia (drain and heal), Ti Bolom (play a Skill first and it turns on the other jumbies), the elites Saapin (with her cobra) and the Fair Maid (pulls a card into the river), and either **Massacooraman** (Capsize: unblocked damage makes your next hand 2 cards short) or **the Lusca** (its hands grab cards; cut a hand to get the card back). Cousin Dolly's Hut and Boysie's Pirogue are the rest stop and shop; three new folk tales (guavas, a crying child, the Chickcharney); a Chickcharney Feather charm; 8 more Folklore Book pages (24). Dawn comes after Chapter 2 and says The Great House is next. The Robber now unlocks by finishing Chapter 1 against either boss. The design calls and next steps are in `../jumbie-road-plan.md`. Then build step 3 continued (2026-12-09): **Chapter 3, The Great House**, the night's last chapter. After Two o'clock (a full heal) comes an old sugar estate under a red sky: Dutchman Jumbies (Bad Luck: 2 cards in your next hand cost 1 more), Imps (they snatch your gold; kill them to get it back, or they run off with it and it comes off the fight's reward), Graveyard Duppies (they get up once more at half health unless Salted), the elites Ole Higue (she puts 2 Throw Rice cards in your deck: throw one and she skips a move to count it, but gets Might +2) and the Dragon (two imps hold its chain; each imp you kill gives it Might 3), and either **the Bookman** (he writes one of your cards in the Book and no copy of it can be played; deal him 15 in one turn to tear the page out) or **the Dutchman** (his Ledger turns your gold into his Guard; beat him and it all comes back). The Estate Kitchen and the Mas Camp are the rest stop and shop; four folk tales (Dame Lorraine's Ball, an Extempo duel with an imp where the Robber has the best odds, Pierrot Grenade, the Dutchman's gold with a Bad Luck curse); 7 more Folklore Book pages (31). Dawn now comes after Chapter 3: the Book is shut, each hero gets an ending, and the dawn screen says Chapter 4 (the Devil in the silk cotton tree) is coming. Then the third hero (2026-12-09): **the Jab Jab**, unlocked by beating either Chapter 2 boss. He has 80 HP and the Tarred Whip (his first attack each fight hits twice; Rolling Calves take triple). **Crack:** each Whip card hits once more for every whip already played that turn (the cards show the live count, "Deal 3 x3"). **Pay the Devil:** his strongest cards cost HP instead of Beats (a red badge; you can never pay your last HP). **Tar:** a Tarred jumbie can't gain Guard. 19 cards of his own, plus Pitch Lake Tar, the Horned Helmet and the Molasses Tin charms; his own opening scene and lines in every boss and strong-jumbie scene; the Jab at the Bridge folk tale ("Pay the devil!") for the other heroes; a Folklore page (32). Then the fourth and last hero (2026-12-09): **the Stickfighter**, a woman from Moruga, unlocked by beating either Chapter 3 boss. She has 66 HP and her Bois (Ready 2 every turn). **Ready:** each jumbie that attacks her gets hit back for Ready plus her Chant (the bubble over an attacking jumbie shows how much). **Chant:** grows by 1 every turn and adds to every counter. **Read:** some cards hit harder if the jumbie you aim at is about to attack. 19 cards of her own, plus the Chantwell's Verse, Kalinda Drum and Gayelle Ring charms; her own opening scene and lines in every boss and strong-jumbie scene; the Gayelle folk tale (a duel for her Kalinda Stick card) for the other heroes; a Folklore page (33). Card names now wrap instead of sliding under the cost badge.

## How to play

- Pick a path up the map: fights, strong jumbies (elites), folk tales (?), Tantie's Porch (rest or upgrade a card), the Parlour (shop) and a treasure chest halfway. The Soucouyant waits at the top.
- You are the Moko Jumbie on the left, marked **YOU**, with a green health bar; the jumbies are on the right, named, with red bars.
- Each turn you get 3 **Beats** to spend on cards. **Drag a card** onto a jumbie to play it (a card with no target: drag it anywhere above your hand; drag it back down to change your mind). Or tap a card to read it, then tap a jumbie (or the card again).
- The bubble over each jumbie shows what it will do on its turn. **Guard** blocks damage until your next turn.
- **Rhythm:** your 3rd card in a turn, and every card after it, triggers that card's Rhythm bonus. Each card rings the next steelpan note.
- **Salt:** Salted jumbies take 50% more damage. The Soucouyant takes double.
- Keyboard: number keys pick a card, Enter plays it, arrow keys aim, E ends the turn, Esc pauses.

## Replay hooks

- Seeded runs: the pause menu and the end screen show the run's seed, and **Play a seed** on the menu replays one (same map, bosses, fights and card offers for the same choices; typed seeds stay off the leaderboard so a known seed can't be practised for a high score). A new map, encounters and card offers every run, with fair randomness ("marble bags", rarity rolled first, a rare chance that creeps up).
- Choices after every fight (pick 1 of 3 cards or skip), a shop, card removal, upgrades and 12 charms.
- Three chapters a night, each with a boss picked from two (shown on the map), so runs differ at the top too.
- Endless: beat all three chapters and Walk another night, harder each time, with a rising score multiplier.
- A score, the best run, and two leaderboards: best run and the **Daily road** (the same seed for everyone each day, UTC).
- A loss tells you how close you were. The run saves at every map step, so it's easy to stop and come back.
- The Folklore Book: a page for every jumbie and folk tale you meet, so there's something to collect besides the score.
- Three more heroes to unlock (the Midnight Robber, the Jab Jab, then the Stickfighter), who each play very differently.

## Run it locally

Serve the folder over http (the `gamedev` preview at http://localhost:8765/html-jumbie-road/, or `node tools/server.js`-style any static server) and open `index.html`.

- `node tools/check.js [runs]`: tests the rules in Node (seeds, map, damage, cards, enemies, events, shop, rewards), then plays a greedy bot through many seeded runs. The bot walks all three chapters; the balance check wants it to finish Chapter 1 in 25-65% of runs, and Chapters 2 and 3 each in 40-80% of the runs that get there, and prints how often each boss is beaten (at Chapter 3: Soucouyant ~62%, Horse 52-70%, Massacooraman 71-78%, Lusca 59-74%, Bookman 53-71%, Dutchman 72-80%). It also checks that every jumbie and folk tale has its picture, Folklore page and named speakers.
- `node tools/playtest.js`: headless Chromium with real taps on a phone (a whole run through all three chapters to dawn, saves, losing), keys on a desktop, a sideways phone, and the account screens. Screenshots go to `playtest-output/` (git-ignored). Needs `NODE_PATH` set to the cached playwright-core (see `../CLAUDE.md`).
- `node tools/shots.js`: screenshots of the story box, a folk tale and the fight's tap-to-read bubbles (a jumbie, a card, a charm) at phone, sideways and desktop sizes, as `playtest-output/look-*.png`.

## Files

| File | What |
|---|---|
| `js/data.js` | All content and tuning: heroes, cards, powers, charms, enemies, the chapters (`ACTS`: name, floors, encounters, boss pool, rest and shop), events, the story (`PEOPLE`, `STORY` scenes, `FOLKLORE` pages), rewards, prices, score. |
| `js/rules.js` | Pure rules (no DOM): seeded RNG, bags, the map, combat, rewards, shop, events. The run is plain JSON. |
| `js/art.js` | SVG art behind keys (`ART.douen`, `ICON.salt`...), so painted art can replace any of it. Fighters are drawn in colour with a dark outline. |
| `js/ui.js` | Screens, input, effects, sound, saves, accounts. |
| `js/arcade.js` | The shared Arcade accounts file (same in every game). |
| `js/icons.js` | Card and charm pictures from game-icons.net, generated by `node tools/icons.js` from `../asset-library` (the key-to-icon list is in that tool). |
| `assets/fx/` | Kenney particle PNGs (white), tinted per effect with a CSS mask. |
| `assets/sound/` | Kenney hit, block and card sounds (.ogg) and the night crickets loop (.mp3). |
| `assets/portraits/` | (Not yet.) Talk-box portraits: `<who>.png`, square, named after the `PEOPLE` key in `js/data.js` (`moko`, `robber`, `anansi`, `soucouyant`...). Add the key to `PORTRAITS` in `js/data.js` to switch it on. |

## Credits

- Card pictures: [game-icons.net](https://game-icons.net) by Lorc, Delapouite, Carl Olsen, Caro Asercion, Darkzaitzev, Andymeneely, Felbrigg, Sbed and Skoll, CC BY 3.0 (credited on the How to play screen too).
- Sounds and particles: [Kenney](https://kenney.nl), CC0.
- Night crickets: Ted Kerr (OpenGameArt), CC0.
- Copied from `../asset-library/`; see its README for the source packs.

## Lessons

- A card game needs no engine: real DOM cards give crisp text on phones, and CSS does the animation. The rules log events (`hit`, `status`, `die`...) and the UI replays them as effects after each redraw.
- Keeping the rules pure made a balance bot cheap: the first enemy numbers let the bot win 98%, and three tuning passes brought it to about half.
- Statuses on the player must count down at the end of the round they matter in, or the damage shown in an intent bubble is wrong.
- Craig's first playtest: "too much black", and he couldn't tell himself from the jumbies. All the fighters were near-black shapes on a near-black sky. The fix (2026-12-08): colourful fighters with dark outlines, a moonlit blue sky and a brown road to stand on, cream cards, and a gold YOU tag with a green bar versus named jumbies with red bars.
