// Cryptid Clash: the cryptids and their moves (DESIGN.md sections 5 and 6).
// No Arcade features here. Sprites are linked to cryptids by `id` in art.ts.
//
// Rarities come from the Cryptid Hunters master list, except Skunk Ape,
// Lizard Man and Ropen, which are not on it (proposed: Common, Uncommon,
// Common). HP already includes the rarity bonus.

namespace Data {
    function m(name: string, power: number, accuracy: number, effect: Effect): Move {
        return new Move(name, power, accuracy, effect)
    }
    function evade(name: string): Move { return new Move(name, 0, 100, Effect.Evade) }
    function guard(name: string): Move { return new Move(name, 0, 100, Effect.Guard) }

    let cache: Species[] = null

    export function roster(): Species[] {
        if (cache) return cache
        cache = [
            new Species("mothman", "Mothman", "Mothman", CType.Sky, Rarity.Uncommon, 110, 9, [
                m("Wing Slash", 24, 95, Effect.None),
                m("Red Stare", 12, 100, Effect.Rattle),
                m("Night Dive", 38, 75, Effect.None),
                evade("Rapid Escape")
            ]),
            new Species("thunderbird", "Thunderbird", "Thunderbird", CType.Sky, Rarity.Legendary, 120, 6, [
                m("Talon Strike", 24, 95, Effect.None),
                m("Wing Gust", 16, 100, Effect.First),
                m("Thunderclap", 44, 80, Effect.Tired),
                guard("Storm Shield")
            ]),
            new Species("bigfoot", "Bigfoot", "Bigfoot", CType.Woods, Rarity.Common, 110, 4, [
                m("Big Swing", 24, 95, Effect.None),
                m("Boulder Toss", 34, 75, Effect.None),
                m("Ground Slam", 44, 80, Effect.Tired),
                evade("Elusive")
            ]),
            new Species("dogman", "Dogman", "Dogman", CType.Woods, Rarity.Rare, 130, 8, [
                m("Claw Rush", 24, 95, Effect.None),
                m("Pounce", 16, 100, Effect.First),
                m("Territorial", 12, 100, Effect.Rattle),
                m("Wild Lunge", 40, 85, Effect.Recoil)
            ]),
            new Species("skunkape", "Skunk Ape", "Skunk Ape", CType.Swamp, Rarity.Common, 120, 3, [
                m("Mud Fist", 24, 95, Effect.None),
                m("Stench Cloud", 12, 100, Effect.Rattle),
                m("Tree Smash", 44, 80, Effect.Tired),
                guard("Moss Nap")
            ]),
            new Species("lizardman", "Lizard Man", "Lizard Man", CType.Swamp, Rarity.Uncommon, 120, 7, [
                m("Claw Swipe", 24, 95, Effect.None),
                m("Swamp Charge", 40, 85, Effect.Recoil),
                m("Marsh Ambush", 16, 100, Effect.First),
                guard("Scaly Hide")
            ]),
            new Species("nessie", "Loch Ness Monster", "Nessie", CType.Water, Rarity.Uncommon, 130, 5, [
                m("Tail Splash", 24, 95, Effect.None),
                m("Loch Wave", 34, 75, Effect.None),
                m("Deep Drink", 18, 95, Effect.Drain),
                evade("Slip Under")
            ]),
            new Species("kraken", "Kraken", "Kraken", CType.Water, Rarity.Legendary, 135, 3, [
                m("Arm Slap", 24, 95, Effect.None),
                m("Squeeze", 18, 95, Effect.Drain),
                m("Whirlpool", 44, 80, Effect.Tired),
                m("Ink Cloud", 12, 100, Effect.Rattle)
            ]),
            new Species("mokele", "Mokele-Mbembe", "Mokele", CType.Prehistoric, Rarity.Legendary, 145, 2, [
                m("Tail Whip", 24, 95, Effect.None),
                m("River Roar", 12, 100, Effect.Rattle),
                m("Giant Stomp", 44, 80, Effect.Tired),
                guard("Thick Skin")
            ]),
            new Species("ropen", "Ropen", "Ropen", CType.Prehistoric, Rarity.Common, 100, 9, [
                m("Beak Jab", 24, 95, Effect.None),
                m("Glow Dive", 38, 75, Effect.None),
                m("Swoop", 16, 100, Effect.First),
                m("Wild Screech", 40, 85, Effect.Recoil)
            ])
        ]
        return cache
    }

    export function byId(id: string): Species {
        for (const s of roster()) if (s.id == id) return s
        return null
    }

    // A few words on what an effect does, for the move menu (26 chars max).
    export function effectText(e: Effect): string {
        switch (e) {
            case Effect.First: return "Strikes before others"
            case Effect.Evade: return "Dodges all attacks"
            case Effect.Guard: return "Halves damage taken"
            case Effect.Rattle: return "Foe's next hit -25%"
            case Effect.Drain: return "Heals half the damage"
            case Effect.Recoil: return "User takes 1/4 damage"
            case Effect.Tired: return "Can't use next round"
            default: return ""
        }
    }
}
