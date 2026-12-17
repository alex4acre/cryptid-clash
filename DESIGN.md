# Cryptid Clash: design document

Version 0.2, December 17, 2026. Changes from 0.1: now a MakeCode Arcade game, with real rarities from the Cryptid Hunters master list.

## 1. The game

Two players share one device. Each builds a team of three cryptids, and the teams fight a turn-based battle in the style of the classic Pokémon video games. Each round, both players secretly choose an action, then watch the round play out together. The first player to knock out all three opposing cryptids wins.

It is a companion to Cryptid Hunters and is for kids and families. A battle should take about 10 to 15 minutes, and a new player should understand it without reading any rules.

### Decided

- Built in MakeCode Arcade, like the existing Cryptid Hunters game
- One shared device, two players, passed back and forth
- Three cryptids per team, with swapping during battle; a swap uses the turn
- Hit points, and three or four moves per cryptid
- Healing gear that uses the turn, from a small bag (two bandages per battle)
- Five types in a loop: Sky, Woods, Swamp, Water, Prehistoric
- Rarity (Common to Legendary) should affect play

### Proposed in this draft

Everything else here is a proposal, mainly how rarity works (section 4), the types and moves given to each cryptid, and all numbers (sections 5 and 6). Open questions are in section 11.

### Not in version 1

Online play, accounts, a computer opponent, leveling up, collecting or unlocking cryptids, saved battles, and gear other than bandages.

## 2. How a game flows

1. **Title:** Start or How to Play. Volume is in the built-in Arcade menu.
2. **Player 1 picks a team** of three. The choice stays hidden.
3. **Pass screen,** then **Player 2 picks a team.**
4. **Reveal:** both teams are shown. The first cryptid each player picked starts in battle.
5. **Battle rounds** (section 3) until one team is out.
6. **Winner screen:** Rematch with the same teams, New Teams, or Title.

Both players may pick the same cryptid, but one team can't contain two of the same.

### Passing the device

Only one pass is needed per round, because the player who picks second in one round picks first in the next.

1. Player A picks an action.
2. Pass screen: "Pass to Player B." Nothing about A's choice is visible. B presses **A** when ready.
3. Player B picks an action.
4. "Both look!" screen, then the round plays out.
5. Next round, B picks first, then passes to A.

Hit points, teams, remaining bandages and status effects are public. Only the action chosen this round is secret. Choosing an action asks for one confirmation, then locks. Every menu opens with the cursor on the first item, and every action makes the same confirm sound, so nothing gives the choice away.

## 3. Battle rules

### Actions

Each player chooses one action per round:

- **Move:** use one of the active cryptid's four moves.
- **Swap:** bring in a teammate that isn't knocked out.
- **Bandage:** restore 40 HP to the active cryptid, up to its maximum. It can't revive a knocked-out cryptid.

### Order within a round

1. Swaps
2. Bandages
3. Evade and guard moves
4. Attacks marked `first`
5. All other attacks

Within steps 4 and 5, higher Speed goes first. Ties are decided at random. An attack hits whichever cryptid is active when it lands, so it can hit one that just swapped in. A cryptid knocked out before its attack loses that attack.

### Damage

There are no attack or defense stats. Calculate in this order and round once at the end, with halves rounding up:

`damage = move power × type multiplier × 0.75 if the attacker is rattled × 0.5 if the target is guarding`

Example: Mothman's Wing Slash (24 power, Sky) does 36 to Bigfoot (Woods). Bigfoot's Big Swing (24 power, Woods) does 18 to Mothman.

### Types

A move always has the same type as the cryptid using it.

**Sky → Woods → Swamp → Water → Prehistoric → back to Sky.** Each type is strong against the next one in the loop.

| Matchup | Multiplier | Message |
|---|---|---|
| Attacker's type beats target's type | 1.5 | "Big hit!" |
| Target's type beats attacker's type | 0.75 | "Not much effect..." |
| Anything else | 1 | none |

### Move effects

Every move uses at most one effect from this list. Effects that depend on a hit do nothing on a miss.

| Effect | Rule |
|---|---|
| `first` | Goes before normal attacks. |
| `evade` | All attacks against this cryptid miss this round. |
| `guard` | This cryptid takes half damage this round. |
| `rattle` | On a hit, the target's next attack does 25% less damage. Used up by that attack even if it misses. Does not stack. |
| `drain` | On a hit, heals the user for half the damage dealt. |
| `recoil` | On a hit, the user takes a quarter of the damage dealt. |
| `tired` | The user can't choose this move next round, whether it hit or missed. |

- A cryptid can't use an evade or guard move in two rounds in a row.
- "Damage dealt" counts only HP actually removed. Drain and recoil round to the nearest whole number, halves up.
- Swapping out clears `rattle`, `tired` and the evade/guard limit. HP stays as it was.

### Knockouts and winning

- When a cryptid is knocked out, its owner chooses a replacement openly. This is free and happens before the next round.
- If both active cryptids are knocked out, the player picking first next round chooses a replacement first.
- A player with no cryptids left loses. If recoil takes out the attacker's last cryptid on the same hit that takes out the opponent's last one, the attacker wins.

## 4. Rarity

Rare cryptids are a little tougher, but they cost more of the team's budget. That makes a Legendary exciting without making it an automatic win.

| Rarity | Team points | HP bonus (already in section 5) |
|---|---|---|
| Common | 1 | 0 |
| Uncommon | 2 | +5 |
| Rare | 3 | +10 |
| Legendary | 4 | +15 |

**A team can cost up to 7 points.** Teams that use the full budget:

- Legendary + Uncommon + Common
- Rare + Rare + Common
- Rare + Uncommon + Uncommon

The team screen shows points remaining. It dims any cryptid that would make a legal team of three impossible.

**Source:** `cryptids_master_v11_photo_clout_2.csv`, the Cryptid Hunters master list. It has 20 cryptids: 1 Common, 8 Uncommon, 7 Rare and 4 Legendary. The rarities in the current game's `data.ts` are placeholders and don't match it (for example, Bigfoot is Rare there and Common in the list). Use the list.

## 5. Starting roster

Two cryptids per type. Speed runs from 1 to 10.

| Cryptid | Type | Rarity | HP | Speed | Sprite exists |
|---|---|---|---|---|---|
| Mothman | Sky | Uncommon | 110 | 9 | no |
| Thunderbird | Sky | Legendary | 120 | 6 | yes |
| Bigfoot | Woods | Common | 110 | 4 | yes |
| Dogman | Woods | Rare | 130 | 8 | yes |
| Skunk Ape | Swamp | Common* | 120 | 3 | yes |
| Lizard Man | Swamp | Uncommon* | 120 | 7 | yes |
| Loch Ness Monster | Water | Uncommon | 130 | 5 | no |
| Kraken | Water | Legendary | 135 | 3 | no |
| Mokele-Mbembe | Prehistoric | Legendary | 145 | 2 | no |
| Ropen | Prehistoric | Common* | 100 | 9 | no |

\* Not in the master list, so this rarity is proposed. Skunk Ape and Lizard Man are in the current game. Ropen is new, to give Prehistoric a second cryptid. When a rarity changes, adjust HP by the difference in bonus.

The battle screen uses short names of 12 characters or fewer: "Nessie" for Loch Ness Monster and "Mokele" for Mokele-Mbembe.

### The other 13 on the master list

| Group | Cryptids |
|---|---|
| Fits a type now | Jersey Devil (Sky, Rare), Werewolf (Woods, Uncommon), Yowie (Woods, Uncommon), Pukwudgie (Woods, Uncommon), Bunyip (Swamp, Legendary), Ogopogo (Water, Rare) |
| No clear type | Chupacabra, Yeti, Vampire, Fresno Nightcrawler, Flatwoods Monster, Mongolian Death Worm, Black Shuck |

Rougarou also has a sprite in the current game but isn't on the list. New Commons are the most useful additions, because they leave the most points for the rest of a team.

## 6. Moves

Each name is 12 characters or fewer so that two fit side by side on the Arcade screen.

The master list's special abilities are card-game rules (Clout, the encounter clock, Trap rolls), so they can't be copied directly. Three names carry over as moves with a battle effect: Bigfoot's Elusive, Mothman's Rapid Escape and Dogman's Territorial.

| Cryptid | Move | Power | Hit % | Effect |
|---|---|---|---|---|
| Mothman | Wing Slash | 24 | 95 | - |
| Mothman | Red Stare | 12 | 100 | rattle |
| Mothman | Night Dive | 38 | 75 | - |
| Mothman | Rapid Escape | - | - | evade |
| Thunderbird | Talon Strike | 24 | 95 | - |
| Thunderbird | Wing Gust | 16 | 100 | first |
| Thunderbird | Thunderclap | 44 | 80 | tired |
| Thunderbird | Storm Shield | - | - | guard |
| Bigfoot | Big Swing | 24 | 95 | - |
| Bigfoot | Boulder Toss | 34 | 75 | - |
| Bigfoot | Ground Slam | 44 | 80 | tired |
| Bigfoot | Elusive | - | - | evade |
| Dogman | Claw Rush | 24 | 95 | - |
| Dogman | Pounce | 16 | 100 | first |
| Dogman | Territorial | 12 | 100 | rattle |
| Dogman | Wild Lunge | 40 | 85 | recoil |
| Skunk Ape | Mud Fist | 24 | 95 | - |
| Skunk Ape | Stench Cloud | 12 | 100 | rattle |
| Skunk Ape | Tree Smash | 44 | 80 | tired |
| Skunk Ape | Moss Nap | - | - | guard |
| Lizard Man | Claw Swipe | 24 | 95 | - |
| Lizard Man | Swamp Charge | 40 | 85 | recoil |
| Lizard Man | Marsh Ambush | 16 | 100 | first |
| Lizard Man | Scaly Hide | - | - | guard |
| Loch Ness Monster | Tail Splash | 24 | 95 | - |
| Loch Ness Monster | Loch Wave | 34 | 75 | - |
| Loch Ness Monster | Deep Drink | 18 | 95 | drain |
| Loch Ness Monster | Slip Under | - | - | evade |
| Kraken | Arm Slap | 24 | 95 | - |
| Kraken | Squeeze | 18 | 95 | drain |
| Kraken | Whirlpool | 44 | 80 | tired |
| Kraken | Ink Cloud | 12 | 100 | rattle |
| Mokele-Mbembe | Tail Whip | 24 | 95 | - |
| Mokele-Mbembe | River Roar | 12 | 100 | rattle |
| Mokele-Mbembe | Giant Stomp | 44 | 80 | tired |
| Mokele-Mbembe | Thick Skin | - | - | guard |
| Ropen | Beak Jab | 24 | 95 | - |
| Ropen | Glow Dive | 38 | 75 | - |
| Ropen | Swoop | 16 | 100 | first |
| Ropen | Wild Screech | 40 | 85 | recoil |

### Balance check

These numbers were tested with 60,000 simulated battles between legal teams, using a simple computer player on both sides.

- Legal teams: 71
- Typical battle: 19 rounds (most were 15 to 23)
- Win rate by cryptid: 49% to 53%
- Win rate by team: 43% to 57%

This only shows that nothing is badly broken. Real players will behave differently, so expect to adjust after playtesting. At 30 to 45 seconds per round, 19 rounds takes about 10 to 14 minutes.

## 7. Look and feel

The Arcade screen is 160×120 pixels with 16 colors, so every word has to earn its place.

| Area | Position (x, y) | Contents |
|---|---|---|
| Opponent info | 2-87, 2-25 | Short name, type icon, HP bar |
| Opponent sprite | 118-149, 4-35 | 32×32 |
| Own sprite | 12-43, 42-73 | 32×32, facing right |
| Own info | 72-157, 48-75 | Short name, type icon, HP bar, HP number |
| Bottom panel | 0-159, 78-119 | Menus or messages |

- **Action menu:** Move, Swap, Bandage (with number left).
- **Move menu:** two columns by two rows in the 8-pixel font. Below it, one line shows power, hit chance and STRONG or WEAK against the current opponent. A second line gives the effect in a few words. Nobody should have to memorize the type loop.
- **Controls:** arrows move the cursor, A selects, B goes back.
- **During playback,** the view stays from the side of the player who picked second, since they are holding the device.
- **Types** use an icon or letter as well as a color.
- **Messages:** one at a time, 26 characters per line at most. A advances.
- **Tone:** spooky but friendly. Cryptids are "knocked out" and slink away. No blood.
- **Art:** use the default Arcade palette. Copy the 32×32 sprites for Bigfoot, Dogman, Thunderbird, Skunk Ape and Lizard Man, plus their 16×16 icons for the team screen, from `art.ts` in `cryptid-hunters`. The other five need new sprites; use a silhouette until then.
- **Sound:** the sequencer in `tunes.ts` can be reused for battle music.

## 8. Technical design

**Platform:** a MakeCode Arcade JavaScript project in its own GitHub repo. It opens in the MakeCode editor through Import URL, and runs in a browser on a phone, tablet or computer, or on Arcade handhelds.

**Language limits:** MakeCode uses Static TypeScript, a subset of TypeScript. There are no npm packages, modules, DOM or JSON imports, and no `any`-style dynamic code. Files share one global scope and load in the order listed in `pxt.json`.

**Main rule:** the battle engine uses no Arcade features (no sprites, screen, controller or sound). It takes the battle and two actions, updates the battle, and returns a list of events. The screen code plays those events back. This also lets the rules be tested quickly in Node, outside MakeCode.

| File, in load order | Contents |
|---|---|
| `rules.ts` | Type loop, multipliers, bandage count and healing, point costs, team budget |
| `data.ts` | Cryptids and moves |
| `engine.ts` | Battle rules and random numbers. No Arcade features |
| `art.ts` | Sprites and icons |
| `tunes.ts` | Music and sounds |
| `ui.ts` | Menus, HP bars, pass screen, message box |
| `main.ts` | Title, team selection, battle loop, winner screen |
| `tools/test.js`, `tools/simulate.js` | Node only; not listed in `pxt.json` |

```ts
const enum CType { Sky, Woods, Swamp, Water, Prehistoric }   // each beats the next
const enum Effect { None, First, Evade, Guard, Rattle, Drain, Recoil, Tired }
const enum ActionKind { Move, Swap, Bandage }

class Move {
    constructor(public name: string, public power: number, public accuracy: number, public effect: Effect) { }
}
class Species {   // fixed data
    constructor(public id: string, public name: string, public shortName: string, public ctype: CType,
        public rarity: number, public hp: number, public speed: number, public moves: Move[]) { }
}
class Fighter {   // one cryptid in a battle
    hp: number; rattled: boolean; tiredMove: number; defendedLastRound: boolean
    constructor(public species: Species) {
        this.hp = species.hp; this.rattled = false; this.tiredMove = -1; this.defendedLastRound = false
    }
}
class Action { constructor(public kind: ActionKind, public index: number) { } }   // index: move or team slot

// On a Battle object:
//   legalActions(player: number): Action[]
//   resolveRound(a: Action, b: Action): BattleEvent[]
//   replaceKnockedOut(player: number, slot: number): void
```

- The engine has its own seeded random number generator. Never call `Math.randomRange` inside it, or tests won't repeat.
- `data.ts` and `rules.ts` must not use Arcade features either, so Node can load them. Link sprites to cryptids by `id` in the UI code.
- Adding a cryptid means adding a data entry and a sprite, with no engine changes.
- After any menu or message closes, wait for A and B to be released before reading input. Cryptid Hunters had a bug where one press closed a dialog and also triggered the next action. Here, that could skip the pass screen.
- Don't show the last action on the pass screen or write it to the console.

## 9. Build phases

Finish and check each phase before starting the next.

**Phase 1: Engine.** `rules.ts`, `data.ts`, `engine.ts` and Node tests, with no screen. Done when:

- Every rule in sections 3 and 4 has a test, including the Mothman and Bigfoot example.
- The same seed and actions always give the same result.
- 10,000 battles with random legal actions all finish without errors.
- The project also compiles in MakeCode Arcade.

**Phase 2: Playable with placeholders.** All screens, using the five existing sprites and silhouettes. Done when:

- Two people can play from the title to a winner on one device, using only arrows, A and B.
- The second player can't find out the first player's choice. Try B, holding A, and pressing A rapidly.
- Illegal choices can't be selected, and each says why ("Tired this round").
- No text is cut off for any cryptid or move.

**Phase 3: Look and sound.** Remaining sprites, hit and knockout animations, HP bars that drain, music and effects. Done when it also works with the volume off.

**Phase 4: Balance and more cryptids.** `simulate.js`, then the six that already fit a type. Done when every cryptid wins 45% to 55% of simulated battles between legal teams.

**Phase 5: Share.** Publish from MakeCode and test the link on a phone and a tablet.

## 10. First playtest

Watch two kids play without helping them, and note:

- Did they understand the pass screen the first time?
- Did anyone peek, or complain about peeking?
- Did they ever swap or use a bandage on purpose?
- Did the game drag? At what point?
- Did they ask for a rematch?

## 11. Open questions

1. **Rarity:** does the 7-point team budget feel right, or would a simpler rule like "one Legendary per team" be better?
2. **Roster:** are these the right ten to start with? Skunk Ape, Lizard Man and Ropen also need their rarities confirmed.
3. **Cryptids with no type:** should Yeti, Chupacabra, Vampire and the others wait, or is a sixth type worth adding?
4. **Gear:** the master list gives each cryptid vulnerabilities, such as Heat Detection or Luring Equipment, and the utility cards include matching items like Thermal Imager and Decoy Bait. Should those become battle gear later?

## Starting prompt for Claude Code

> Read DESIGN.md. This is a MakeCode Arcade project. Plan Phase 1 only, and list anything in the rules that is unclear or contradictory before writing code. Then build the engine with tests. Stop when the Phase 1 checks pass.
