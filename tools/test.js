// Phase 1 checks for the Cryptid Clash engine. Run: cd tools && npm install && npm test
const assert = require("assert")
const E = require("./load.js")()
const { Rules, Data, Move, Species, Battle, BattleAction, Cpu, Rng, CType, Effect, ActionKind, Rarity, EvKind } = E

let passed = 0
const failures = []
function test(name, fn) {
    try { fn(); passed++ } catch (e) { failures.push(name + "\n    " + (e && e.message)) }
}

// ---------------------------------------------------------------- helpers
const MOVE = i => new BattleAction(ActionKind.Move, i)
const SWAP = i => new BattleAction(ActionKind.Swap, i)
const BANDAGE = new BattleAction(ActionKind.Bandage, 0)
const sp = id => Data.byId(id)

// A plain test cryptid: moves are [24 power hit, first, rattle, extra].
function fake(id, ctype, hp, speed, extra) {
    return new Species(id, id, id, ctype, Rarity.Common, hp, speed, [
        new Move("Hit", 24, 100, Effect.None),
        new Move("Quick", 16, 100, Effect.First),
        new Move("Scare", 12, 100, Effect.Rattle),
        extra || new Move("Big", 44, 100, Effect.Tired)
    ])
}
// Random numbers that always hit and always pick 0.
const SURE = { int: () => 0, chance: () => true, next: () => 0 }
const NEVER = { int: () => 0, chance: () => false, next: () => 0 }

function battle(teamA, teamB, rng) {
    const b = new Battle(teamA, teamB, 1)
    if (rng) b.rng = rng
    return b
}
function hp(b, p) { return b.active(p).hp }
function kinds(ev) { return ev.map(e => e.kind) }

// ---------------------------------------------------------------- types
test("type loop: each type beats the next", () => {
    const loop = [CType.Sky, CType.Woods, CType.Swamp, CType.Water, CType.Prehistoric]
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
            const m = Rules.multiplier(loop[i], loop[j])
            if (j == (i + 1) % 5) assert.strictEqual(m, 1.5)
            else if (i == (j + 1) % 5) assert.strictEqual(m, 0.75)
            else assert.strictEqual(m, 1)
        }
    }
})

// The rule tests below use plain power numbers. In the game every hit is
// Rules.HIT times harder, so it's switched off for them and checked on its own.
const GAME_HIT = Rules.HIT
Rules.HIT = 1

test("every hit is 1.5 times harder in the game: Talon Strike does 54 to Bigfoot", () => {
    assert.strictEqual(GAME_HIT, 1.5)
    Rules.HIT = GAME_HIT
    try {
        const b = battle([sp("thunderbird"), sp("ropen"), sp("skunkape")], [sp("bigfoot"), sp("ropen"), sp("skunkape")], SURE)
        b.resolveRound(MOVE(0), MOVE(0))
        assert.strictEqual(hp(b, 1), 105 - 54)                  // 24 x 1.5 strong x 1.5
        assert.strictEqual(hp(b, 0), 120 - 27)                  // 24 x 0.75 weak x 1.5
        assert.strictEqual(Rules.damage(24, 1, false, true), 18)
    } finally { Rules.HIT = 1 }
})

test("example: Talon Strike does 36 to Bigfoot, Big Swing does 18 to Thunderbird", () => {
    const b = battle([sp("thunderbird"), sp("ropen"), sp("skunkape")], [sp("bigfoot"), sp("ropen"), sp("skunkape")], SURE)
    const ev = b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(hp(b, 1), 105 - 36)
    assert.strictEqual(hp(b, 0), 120 - 18)
    const msgs = ev.map(e => e.text).join("|")
    assert.ok(msgs.includes("Big hit!"), msgs)
    assert.ok(msgs.includes("Not much effect..."), msgs)
})

test("damage formula and rounding (halves up, once at the end)", () => {
    assert.strictEqual(Rules.damage(24, 1, false, false), 24)
    assert.strictEqual(Rules.damage(24, 0.75, true, false), 14)      // 13.5 -> 14
    assert.strictEqual(Rules.damage(24, 1.5, true, true), 14)        // 13.5 -> 14
    assert.strictEqual(Rules.damage(38, 0.75, false, true), 14)      // 14.25 -> 14
    assert.strictEqual(Rules.damage(44, 0.75, true, true), 12)       // 12.375 -> 12
    assert.strictEqual(Rules.damage(12, 0.75, true, true), 3)        // 3.375 -> 3
    assert.strictEqual(Rules.damage(18, 1.5, false, true), 14)       // 13.5 -> 14
    assert.strictEqual(Rules.round(2.5), 3)
    assert.strictEqual(Rules.round(2.4999), 2)
})

// ---------------------------------------------------------------- order
test("swaps go before attacks; the attack hits the cryptid that swapped in", () => {
    const A = fake("A", CType.Woods, 100, 5), B = fake("B", CType.Woods, 100, 5), C = fake("C", CType.Woods, 100, 5)
    const b = battle([A, B, C], [fake("X", CType.Woods, 100, 9), B, C], SURE)
    const ev = b.resolveRound(SWAP(1), MOVE(0))
    assert.strictEqual(b.sides[0].active, 1)
    assert.strictEqual(b.sides[0].team[0].hp, 100)
    assert.strictEqual(b.sides[0].team[1].hp, 76)
    assert.strictEqual(ev[0].kind, EvKind.Swap)
})

test("bandages go before attacks and heal 40 up to the maximum", () => {
    const b = battle([fake("A", CType.Woods, 100, 5), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 9), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.active(0).hp = 50
    b.resolveRound(BANDAGE, MOVE(0))
    assert.strictEqual(hp(b, 0), 50 + 40 - 24)
    assert.strictEqual(b.sides[0].bandages, 1)
    b.active(0).hp = 90
    b.resolveRound(BANDAGE, MOVE(1))
    assert.strictEqual(hp(b, 0), 100 - 16)                          // only 10 healed
    assert.strictEqual(b.sides[0].bandages, 0)
    b.active(0).hp = 50
    assert.strictEqual(b.bandageProblem(0), "No bandages left")
})

test("bandage is not allowed at full HP and can't revive", () => {
    const b = battle([fake("A", CType.Woods, 100, 5), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 9), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    assert.strictEqual(b.bandageProblem(0), "Already at full HP")
    b.active(0).hp = 0
    assert.notStrictEqual(b.problem(0, BANDAGE), "")
    assert.ok(b.needsReplacement(0))
})

test("evade moves go before `first` attacks, and all attacks miss", () => {
    const dodge = new Move("Dodge", 0, 100, Effect.Evade)
    const b = battle([fake("A", CType.Woods, 100, 1, dodge), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 9), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    const ev = b.resolveRound(MOVE(3), MOVE(1))
    assert.strictEqual(hp(b, 0), 100)
    assert.strictEqual(ev[0].kind, EvKind.Defend)
    assert.ok(kinds(ev).includes(EvKind.Miss))
})

test("guard halves damage this round only", () => {
    const g = new Move("Guard", 0, 100, Effect.Guard)
    const b = battle([fake("A", CType.Woods, 100, 1, g), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 9), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(3), MOVE(0))
    assert.strictEqual(hp(b, 0), 88)
    b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(hp(b, 0), 64)
})

test("`first` attacks go before faster normal attacks", () => {
    const b = battle([fake("Slow", CType.Woods, 100, 1), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("Fast", CType.Woods, 100, 9), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    const ev = b.resolveRound(MOVE(1), MOVE(0))
    const uses = ev.filter(e => e.kind == EvKind.Use).map(e => e.player)
    assert.strictEqual(uses.join(), "0,1")
})

test("higher Speed goes first; both `first` moves also go by Speed", () => {
    for (const mv of [0, 1]) {
        const b = battle([fake("Slow", CType.Woods, 100, 3), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
            [fake("Fast", CType.Woods, 100, 8), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
        const ev = b.resolveRound(MOVE(mv), MOVE(mv))
        assert.strictEqual(ev.filter(e => e.kind == EvKind.Use).map(e => e.player).join(), "1,0")
    }
})

test("Speed ties are decided at random", () => {
    const seen = new Set()
    for (let seed = 1; seed < 60; seed++) {
        const b = new Battle([fake("A", CType.Woods, 100, 5), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
            [fake("X", CType.Woods, 100, 5), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], seed)
        const ev = b.resolveRound(MOVE(2), MOVE(2))
        seen.add(ev.filter(e => e.kind == EvKind.Use)[0].player)
    }
    assert.strictEqual(seen.size, 2)
})

test("a cryptid knocked out before its attack loses that attack", () => {
    const b = battle([fake("A", CType.Woods, 100, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.active(1).hp = 20
    const ev = b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(hp(b, 0), 100)
    assert.strictEqual(ev.filter(e => e.kind == EvKind.Use).length, 1)
    assert.ok(kinds(ev).includes(EvKind.Knockout))
    assert.strictEqual(b.winner, -1)
})

// ---------------------------------------------------------------- effects
test("rattle: next attack does 25% less, used up even on a miss, no stacking", () => {
    const b = battle([fake("A", CType.Woods, 200, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 200, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(2), MOVE(2))                      // both scare; X hits A while rattled: 12*.75=9
    assert.strictEqual(hp(b, 0), 200 - 9)
    assert.strictEqual(b.active(0).rattled, true)        // A was rattled by X
    assert.strictEqual(b.active(1).rattled, false)       // X used its rattle up
    b.resolveRound(MOVE(2), MOVE(1))                      // X's Quick goes first (not rattled): 16
    assert.strictEqual(hp(b, 0), 191 - 16)
    // A rattled twice: still only -25%
    b.active(0).rattled = true
    b.rng = NEVER
    b.resolveRound(MOVE(0), MOVE(0))                      // both miss, A's rattle used up
    assert.strictEqual(b.active(0).rattled, false)
    b.rng = SURE
    b.resolveRound(MOVE(0), MOVE(2))
    // X took 12 (round 1), 9 (round 2, A was rattled), then a full-power 24
    assert.strictEqual(hp(b, 1), 200 - 12 - 9 - 24)
})

test("rattle does nothing on a miss", () => {
    const b = battle([fake("A", CType.Woods, 100, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], NEVER)
    b.resolveRound(MOVE(2), MOVE(0))
    assert.strictEqual(b.active(1).rattled, false)
})

test("drain heals half of the HP actually removed, up to the maximum", () => {
    const sip = new Move("Sip", 18, 100, Effect.Drain)
    const b = battle([fake("A", CType.Woods, 100, 9, sip), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.active(0).hp = 50
    b.resolveRound(MOVE(3), MOVE(2))
    assert.strictEqual(hp(b, 1), 82)
    assert.strictEqual(hp(b, 0), 50 + 9 - 12)
    b.active(1).hp = 5                                    // only 5 removed -> heals 3 (2.5 rounds up)
    b.active(0).hp = 50
    b.resolveRound(MOVE(3), MOVE(0))
    assert.strictEqual(hp(b, 0), 53)
    // capped at max
    const b2 = battle([fake("A", CType.Woods, 100, 9, sip), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b2.active(0).hp = 98
    b2.resolveRound(MOVE(3), MOVE(3))   // X is slower; A drains first
    assert.ok(hp(b2, 0) <= 100)
})

test("recoil: the user takes a quarter of the damage dealt", () => {
    const lunge = new Move("Lunge", 40, 100, Effect.Recoil)
    const b = battle([fake("A", CType.Woods, 100, 9, lunge), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(3), MOVE(2))
    assert.strictEqual(hp(b, 1), 60)
    assert.strictEqual(hp(b, 0), 100 - 10 - 12)
    b.active(1).hp = 6                                     // 6 dealt -> 1.5 -> 2 recoil
    b.resolveRound(MOVE(3), MOVE(0))
    assert.strictEqual(hp(b, 0), 78 - 2)
})

test("tired: the move can't be chosen next round, hit or miss; free again after", () => {
    const b = battle([fake("A", CType.Woods, 300, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 300, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], NEVER)
    b.resolveRound(MOVE(3), MOVE(0))                      // missed
    assert.strictEqual(b.moveProblem(0, 3), "Too tired this round")
    assert.ok(!b.legalActions(0).some(a => a.kind == ActionKind.Move && a.index == 3))
    b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(b.moveProblem(0, 3), "")
})

test("evade or guard can't be used two rounds in a row", () => {
    const g = new Move("Guard", 0, 100, Effect.Guard)
    const b = battle([fake("A", CType.Woods, 300, 9, g), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 300, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(3), MOVE(0))
    assert.notStrictEqual(b.moveProblem(0, 3), "")
    b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(b.moveProblem(0, 3), "")
})

test("swapping out clears rattle, tired and the evade/guard limit; HP stays", () => {
    const g = new Move("Guard", 0, 100, Effect.Guard)
    const b = battle([fake("A", CType.Woods, 300, 9, g), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 300, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(3), MOVE(2))                       // A guards; X rattles A
    const a = b.active(0)
    assert.ok(a.rattled && a.defendedLastRound)
    const hpBefore = a.hp
    b.resolveRound(SWAP(1), MOVE(0))
    assert.ok(!a.rattled && !a.defendedLastRound && a.tiredMove == -1)
    assert.strictEqual(a.hp, hpBefore)
    // tired also cleared
    const b2 = battle([fake("A", CType.Woods, 300, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 300, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b2.resolveRound(MOVE(3), MOVE(0))
    b2.resolveRound(SWAP(1), MOVE(0))
    b2.resolveRound(SWAP(0), MOVE(0))
    assert.strictEqual(b2.moveProblem(0, 3), "")
})

test("illegal swaps: the active cryptid or a knocked-out one", () => {
    const b = battle([fake("A", CType.Woods, 100, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.sides[0].team[2].hp = 0
    assert.strictEqual(b.swapProblem(0, 0), "Already in battle")
    assert.strictEqual(b.swapProblem(0, 2), "Knocked out")
    assert.strictEqual(b.swapProblem(0, 1), "")
})

// ---------------------------------------------------------------- knockouts and winning
test("knocked-out cryptids are replaced openly between rounds", () => {
    const b = battle([fake("A", CType.Woods, 100, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 10, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.resolveRound(MOVE(0), MOVE(0))
    assert.ok(b.needsReplacement(1))
    assert.ok(!b.needsReplacement(0))
    b.replaceKnockedOut(1, 0)                              // can't pick the knocked-out one
    assert.strictEqual(b.sides[1].active, 0)
    b.replaceKnockedOut(1, 2)
    assert.strictEqual(b.sides[1].active, 2)
    assert.ok(!b.needsReplacement(1))
})

test("the first picker alternates each round", () => {
    const b = battle([sp("bigfoot"), sp("ropen"), sp("skunkape")], [sp("bigfoot"), sp("ropen"), sp("skunkape")], SURE)
    assert.strictEqual(b.firstPicker, 0)
    b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(b.firstPicker, 1)
    b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(b.firstPicker, 0)
})

test("a player with no cryptids left loses", () => {
    const b = battle([fake("A", CType.Woods, 100, 9), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 10, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.sides[1].team[1].hp = 0
    b.sides[1].team[2].hp = 0
    const ev = b.resolveRound(MOVE(0), MOVE(0))
    assert.strictEqual(b.winner, 0)
    assert.strictEqual(ev[ev.length - 1].kind, EvKind.Win)
    assert.strictEqual(ev.filter(e => e.kind == EvKind.Use).length, 1)
    assert.strictEqual(b.legalActions(0).length, 0)
})

test("recoil that takes out the attacker's last cryptid on the winning hit: attacker wins", () => {
    const lunge = new Move("Lunge", 40, 100, Effect.Recoil)
    const b = battle([fake("A", CType.Woods, 100, 9, lunge), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    for (const p of [0, 1]) { b.sides[p].team[1].hp = 0; b.sides[p].team[2].hp = 0 }
    b.active(0).hp = 5
    b.active(1).hp = 40
    b.resolveRound(MOVE(3), MOVE(0))
    assert.strictEqual(hp(b, 0), 0)
    assert.strictEqual(hp(b, 1), 0)
    assert.strictEqual(b.winner, 0)
})

test("recoil that takes out the attacker's last cryptid otherwise loses", () => {
    const lunge = new Move("Lunge", 40, 100, Effect.Recoil)
    const b = battle([fake("A", CType.Woods, 100, 9, lunge), fake("B", CType.Woods, 100, 5), fake("C", CType.Woods, 100, 5)],
        [fake("X", CType.Woods, 100, 1), fake("Y", CType.Woods, 100, 5), fake("Z", CType.Woods, 100, 5)], SURE)
    b.sides[0].team[1].hp = 0; b.sides[0].team[2].hp = 0
    b.active(0).hp = 5
    b.resolveRound(MOVE(3), MOVE(0))
    assert.strictEqual(b.winner, 1)
})

// ---------------------------------------------------------------- rarity
test("rarity points and the 7-point budget", () => {
    assert.deepStrictEqual([0, 1, 2, 3].map(r => Rules.points(r)), [1, 2, 3, 4])
    assert.ok(Rules.isLegalTeam([sp("thunderbird"), sp("yowie"), sp("bigfoot")]))      // L+U+C = 7
    assert.ok(Rules.isLegalTeam([sp("ogopogo"), sp("yowie"), sp("nessie")]))            // R+U+U = 7
    assert.ok(!Rules.isLegalTeam([sp("thunderbird"), sp("kraken"), sp("bigfoot")]))      // 9
    assert.ok(!Rules.isLegalTeam([sp("bigfoot"), sp("bigfoot"), sp("ropen")]))           // repeat
    assert.ok(!Rules.isLegalTeam([sp("bigfoot"), sp("ropen")]))                          // too few
})

test("rarities and HP match the roster (DESIGN.md, tuned in phase 4)", () => {
    const want = {
        thunderbird: [Rarity.Legendary, 120, 6], bigfoot: [Rarity.Common, 105, 4],
        skunkape: [Rarity.Common, 120, 3], lizardman: [Rarity.Uncommon, 120, 7],
        nessie: [Rarity.Uncommon, 130, 5], kraken: [Rarity.Legendary, 135, 3], mokele: [Rarity.Legendary, 145, 2],
        ropen: [Rarity.Common, 100, 9],
       
        yowie: [Rarity.Uncommon, 120, 4], bunyip: [Rarity.Legendary, 140, 3],
        ogopogo: [Rarity.Rare, 130, 6], nandibear: [Rarity.Uncommon, 125, 6], yeti: [Rarity.Rare, 125, 4],
        kongamato: [Rarity.Uncommon, 110, 8], burrunjor: [Rarity.Legendary, 115, 5], emela: [Rarity.Rare, 135, 4],
        mbielu: [Rarity.Uncommon, 130, 3], champ: [Rarity.Common, 120, 5], velociraptor: [Rarity.Common, 95, 10],
        tombstone: [Rarity.Rare, 125, 7]
    }
    assert.strictEqual(Data.roster().length, 20)
    for (const s of Data.roster()) {
        assert.deepStrictEqual([s.rarity, s.hp, s.speed], want[s.id], s.id)
        assert.strictEqual(s.moves.length, 4)
        assert.ok(s.shortName.length <= 12, s.shortName)
        for (const m of s.moves) assert.ok(m.name.length <= 12, m.name)
    }
    const types = Data.roster().map(s => s.ctype)
    assert.strictEqual([0, 1, 2, 3, 4].map(t => types.filter(x => x == t).length).join(), "3,3,5,4,5")
    assert.strictEqual(new Set(Data.roster().map(s => s.id)).size, 20)
})

test("canAdd dims cryptids that would make a legal team impossible", () => {
    const roster = Data.roster()
    // After a Legendary, another Legendary is impossible; a Rare too (4+3=7, no points left for a third).
    const team = [sp("kraken")]
    assert.ok(!Rules.canAdd(team, sp("thunderbird"), roster))
    assert.ok(!Rules.canAdd(team, sp("ogopogo"), roster))
    assert.ok(Rules.canAdd(team, sp("yowie"), roster))
    assert.ok(Rules.canAdd(team, sp("ropen"), roster))
    assert.ok(!Rules.canAdd(team, sp("kraken"), roster))   // already on the team
    // After Legendary + Uncommon, only Commons fit.
    team.push(sp("nessie"))
    for (const s of roster) assert.strictEqual(Rules.canAdd(team, s, roster), s.rarity == Rarity.Common, s.id)
})

test("there are 615 legal teams", () => {
    const r = Data.roster()
    let n = 0
    for (let i = 0; i < r.length; i++)
        for (let j = i + 1; j < r.length; j++)
            for (let k = j + 1; k < r.length; k++)
                if (Rules.isLegalTeam([r[i], r[j], r[k]])) n++
    assert.strictEqual(n, 615)
})

// ---------------------------------------------------------------- whole battles
function randomBattle(seed, pickSeed) {
    const r = Data.roster()
    const pick = new E.Rng(pickSeed)
    function team() {
        const t = []
        while (t.length < 3) {
            const options = r.filter(s => Rules.canAdd(t, s, r))
            t.push(options[pick.int(options.length)])
        }
        return t
    }
    const b = new Battle(team(), team(), seed)
    const log = []
    let rounds = 0
    while (b.winner < 0) {
        if (++rounds > 500) throw new Error("battle did not finish")
        const acts = [0, 1].map(p => {
            const legal = b.legalActions(p)
            if (legal.length == 0) throw new Error("no legal action for P" + (p + 1))
            return legal[pick.int(legal.length)]
        })
        for (const ev of b.resolveRound(acts[0], acts[1])) log.push(ev.kind + ":" + ev.player + ":" + ev.value + ":" + ev.text)
        for (const p of [b.firstPicker, 1 - b.firstPicker]) {
            if (b.needsReplacement(p)) {
                const slots = [0, 1, 2].filter(i => !b.sides[p].team[i].isOut())
                b.replaceKnockedOut(p, slots[pick.int(slots.length)])
            }
            for (const f of b.sides[p].team) if (f.hp < 0 || f.hp > f.species.hp) throw new Error("bad HP " + f.hp)
        }
    }
    return { winner: b.winner, rounds, log: log.join("\n") }
}

test("the same seed and actions always give the same result", () => {
    for (let s = 1; s <= 20; s++) {
        const a = randomBattle(s, s * 7), b = randomBattle(s, s * 7)
        assert.strictEqual(a.log, b.log)
    }
    assert.notStrictEqual(randomBattle(1, 7).log, randomBattle(2, 7).log)
})

test("10,000 battles with random legal actions all finish without errors", () => {
    for (let s = 1; s <= 10000; s++) randomBattle(s, s + 100000)
})

// ---------------------------------------------------------------- CPU
// One CPU battle: returns the winner. levels[p] is player p's CPU level.
function cpuBattle(seed, levels) {
    const rng = new Rng(seed)
    const roster = Data.roster()
    const teams = [Cpu.team(roster, levels[0], rng), Cpu.team(roster, levels[1], rng)]
    for (const t of teams) assert.ok(Rules.isLegalTeam(t), t.map(s => s.id).join())
    const b = new Battle(teams[0], teams[1], seed * 7 + 1)
    while (b.winner < 0) {
        assert.ok(b.round < 200, "battle runs forever")
        const acts = [0, 1].map(p => Cpu.choose(b, p, levels[p], rng))
        for (let p = 0; p < 2; p++) assert.strictEqual(b.problem(p, acts[p]), "", "CPU chose something not allowed")
        b.resolveRound(acts[0], acts[1])
        for (const p of [0, 1]) {
            if (!b.needsReplacement(p)) continue
            const i = Cpu.replacement(b, p, levels[p], rng)
            assert.ok(i >= 0 && !b.sides[p].team[i].isOut(), "CPU sent in a knocked-out cryptid")
            b.replaceKnockedOut(p, i)
        }
    }
    return b.winner
}

test("the CPU makes legal teams, choices and replacements, at both levels", () => {
    for (let s = 1; s <= 300; s++) cpuBattle(s, [s % 2, (s >> 1) % 2])
})

test("Hard CPU beats Easy CPU most of the time", () => {
    let hard = 0
    const N = 1000
    for (let s = 1; s <= N; s++) {
        const hardSide = s % 2
        const levels = hardSide ? [Cpu.EASY, Cpu.HARD] : [Cpu.HARD, Cpu.EASY]
        if (cpuBattle(s, levels) == hardSide) hard++
    }
    console.log("    Hard beat Easy in " + Math.round(hard * 100 / N) + "% of battles")
    assert.ok(hard > N * 0.6, "only " + hard)
})

// ---------------------------------------------------------------- report
for (const f of failures) console.log("FAIL " + f)
console.log(passed + " passed, " + failures.length + " failed")
process.exit(failures.length ? 1 : 0)
