// The computer player for vs CPU. Engine only (no Arcade APIs), so the tests
// can play it in Node.
//
// Easy picks a random team and often a random action. Hard spends the whole
// budget on three different types, picks the move that does the most for its
// chance to hit, bandages when it's low, and switches out of a bad matchup.

namespace Cpu {
    export const EASY = 0
    export const HARD = 1
    export const LEVEL_NAMES = ["Easy", "Hard"]

    // A legal team of three
    export function team(roster: Species[], level: number, rng: Rng): Species[] {
        let best: Species[] = null
        let bestScore = -1
        const tries = level == HARD ? 40 : 1
        for (let t = 0; t < tries; t++) {
            const picked: Species[] = []
            while (picked.length < Rules.TEAM_SIZE) {
                const options = roster.filter(s => Rules.canAdd(picked, s, roster))
                picked.push(options[rng.int(options.length)])
            }
            // Hard: use all the points, on as many types as it can
            let score = Rules.teamCost(picked) * 10 + rng.int(10)
            const types: number[] = []
            for (const s of picked) if (types.indexOf(s.ctype) < 0) types.push(s.ctype)
            score += types.length * 30
            if (score > bestScore) {
                bestScore = score
                best = picked
            }
        }
        return best
    }

    // About how good action a is for player p this round
    export function value(b: Battle, p: number, a: BattleAction): number {
        const f = b.active(p)
        const t = b.active(1 - p)
        const mine = Rules.multiplier(f.species.ctype, t.species.ctype)
        const theirs = Rules.multiplier(t.species.ctype, f.species.ctype)
        if (a.kind == ActionKind.Bandage) {
            const heal = Math.min(Rules.BANDAGE_HEAL, f.species.hp - f.hp)
            return f.hp * 100 < f.species.hp * 40 ? heal : heal / 4
        }
        if (a.kind == ActionKind.Swap) {
            const s = b.sides[p].team[a.index]
            const next = Rules.multiplier(s.species.ctype, t.species.ctype)
            const back = Rules.multiplier(t.species.ctype, s.species.ctype)
            // only worth it out of a bad matchup into a better one
            if (theirs > 1 && back <= 1 && s.hp > f.hp) return 20 + (next > 1 ? 15 : 0)
            return 0
        }
        const m = f.species.moves[a.index]
        if (m.isDefend()) return theirs > 1 ? 18 : 8
        let v = Rules.damage(m.power, mine, f.rattled, false) * m.accuracy / 100
        if (m.effect == Effect.Rattle) v += 6
        if (m.effect == Effect.Drain) v += Math.min(v / 2, f.species.hp - f.hp)
        if (m.effect == Effect.Tired) v -= 8
        if (m.effect == Effect.Recoil) v -= v / 4
        // finish it off before it can hit back
        if (Rules.damage(m.power, mine, f.rattled, false) >= t.hp) v += m.effect == Effect.First ? 40 : 20
        return v
    }

    // The action for player p
    export function choose(b: Battle, p: number, level: number, rng: Rng): BattleAction {
        const legal = b.legalActions(p)
        if (level == EASY && rng.chance(40)) return legal[rng.int(legal.length)]
        let best = legal[0]
        let bestValue = -1000000
        const noise = level == EASY ? 15 : 4
        for (const a of legal) {
            const v = value(b, p, a) + rng.int(noise)
            if (v > bestValue) {
                bestValue = v
                best = a
            }
        }
        return best
    }

    // Who goes in after a knockout: the team slot
    export function replacement(b: Battle, p: number, level: number, rng: Rng): number {
        const side = b.sides[p]
        const t = b.active(1 - p)
        let best = -1
        let bestValue = -1000000
        for (let i = 0; i < side.team.length; i++) {
            const f = side.team[i]
            if (f.isOut()) continue
            let v = rng.int(10)
            if (level == HARD) {
                v += Rules.multiplier(f.species.ctype, t.species.ctype) * 40
                v -= Rules.multiplier(t.species.ctype, f.species.ctype) * 40
                v += f.hp / 4
            }
            if (v > bestValue) {
                bestValue = v
                best = i
            }
        }
        return best
    }
}
