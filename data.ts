// Cryptid Clash: the cryptids and their moves (DESIGN.md sections 5 and 6).
// No Arcade features here. Sprites are linked to cryptids by `id` in art.ts.
//
// Rarities come from the Cryptid Hunters master list where DESIGN.md gives
// them. Proposed (not confirmed): Skunk Ape (Common), Lizard Man (Uncommon),
// Ropen (Common), Nandi Bear (Uncommon), Yeti (Rare), Kongamato (Uncommon),
// Burrunjor (Legendary), Emela-ntouka (Rare), Mbielu-mbielu-mbielu (Uncommon),
// Champ (Common), Velociraptor (Common) and Tombstone Thunderbird (Rare).
// HP already includes the rarity bonus. The roster is ordered by type, which
// is also the order of the team-pick grid.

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
            new Species("thunderbird", "Thunderbird", "Thunderbird", CType.Sky, Rarity.Legendary, 120, 6, [
                m("Talon Strike", 24, 95, Effect.None),
                m("Wing Gust", 16, 100, Effect.First),
                m("Thunderclap", 44, 80, Effect.Tired),
                guard("Storm Shield")
            ]),
            new Species("tombstone", "Tombstone Thunderbird", "Tombstone", CType.Sky, Rarity.Rare, 125, 7, [
                m("Wing Smash", 24, 95, Effect.None),
                m("Shadow Swoop", 16, 100, Effect.First),
                m("Desert Dive", 38, 75, Effect.None),
                guard("Wing Shield")
            ]),
            new Species("kongamato", "Kongamato", "Kongamato", CType.Sky, Rarity.Uncommon, 110, 8, [
                m("Beak Snap", 24, 95, Effect.None),
                m("Wing Buffet", 16, 100, Effect.First),
                m("Screech", 12, 100, Effect.Rattle),
                m("Boat Breaker", 40, 85, Effect.Recoil)
            ]),
            new Species("bigfoot", "Bigfoot", "Bigfoot", CType.Woods, Rarity.Common, 105, 4, [
                m("Big Swing", 24, 95, Effect.None),
                m("Boulder Toss", 34, 75, Effect.None),
                m("Ground Slam", 44, 80, Effect.Tired),
                evade("Elusive")
            ]),
            new Species("yowie", "Yowie", "Yowie", CType.Woods, Rarity.Uncommon, 120, 4, [
                m("Club Swing", 24, 95, Effect.None),
                m("Rock Hurl", 34, 80, Effect.None),
                m("Outback Roar", 12, 100, Effect.Rattle),
                guard("Thick Fur")
            ]),
            new Species("burrunjor", "Burrunjor", "Burrunjor", CType.Woods, Rarity.Legendary, 115, 5, [
                m("Big Chomp", 24, 95, Effect.None),
                m("Stampede", 34, 75, Effect.None),
                m("Roar", 12, 100, Effect.Rattle),
                m("Tail Smash", 44, 80, Effect.Tired)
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
            new Species("bunyip", "Bunyip", "Bunyip", CType.Swamp, Rarity.Legendary, 140, 3, [
                m("Chomp", 24, 95, Effect.None),
                m("Bellow", 12, 100, Effect.Rattle),
                m("Drag Under", 18, 95, Effect.Drain),
                m("Mud Crush", 44, 80, Effect.Tired)
            ]),
            new Species("emela", "Emela-ntouka", "Emela-ntouka", CType.Swamp, Rarity.Rare, 135, 4, [
                m("Horn Gore", 24, 95, Effect.None),
                m("Tail Thump", 34, 75, Effect.None),
                m("River Charge", 40, 85, Effect.Recoil),
                guard("Mud Wallow")
            ]),
            new Species("mbielu", "Mbielu-mbielu-mbielu", "Mbielu", CType.Swamp, Rarity.Uncommon, 130, 3, [
                m("Tail Spikes", 24, 95, Effect.None),
                m("Swamp Hiss", 12, 100, Effect.Rattle),
                m("Spike Swing", 44, 80, Effect.Tired),
                guard("Plate Guard")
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
            new Species("ogopogo", "Ogopogo", "Ogopogo", CType.Water, Rarity.Rare, 130, 6, [
                m("Coil Whip", 24, 95, Effect.None),
                m("Lake Surge", 34, 75, Effect.None),
                m("Snake Lunge", 40, 85, Effect.Recoil),
                evade("Dive Deep")
            ]),
            new Species("champ", "Champ", "Champ", CType.Water, Rarity.Common, 120, 5, [
                m("Fin Slap", 24, 95, Effect.None),
                m("Lake Rush", 16, 100, Effect.First),
                m("Gulp", 18, 95, Effect.Drain),
                evade("Submerge")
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
            ]),
            new Species("nandibear", "Nandi Bear", "Nandi Bear", CType.Prehistoric, Rarity.Uncommon, 125, 6, [
                m("Maul", 24, 95, Effect.None),
                m("Night Prowl", 16, 100, Effect.First),
                m("Hump Charge", 40, 85, Effect.Recoil),
                guard("Bristle Up")
            ]),
            new Species("yeti", "Yeti", "Yeti", CType.Prehistoric, Rarity.Rare, 125, 4, [
                m("Icy Punch", 24, 95, Effect.None),
                m("Snowball", 34, 75, Effect.None),
                m("Frost Roar", 12, 100, Effect.Rattle),
                m("Avalanche", 44, 80, Effect.Tired)
            ]),
            new Species("velociraptor", "Velociraptor", "Velociraptor", CType.Prehistoric, Rarity.Common, 95, 10, [
                m("Sickle Claw", 24, 95, Effect.None),
                m("Quick Bite", 16, 100, Effect.First),
                m("Leap Slash", 38, 75, Effect.None),
                evade("Clever Dodge")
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
