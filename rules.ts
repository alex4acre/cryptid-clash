// Cryptid Clash: fixed rules and the shapes of the game data.
// No Arcade features here (no sprites, screen, controller or sound), so the
// rules can also be loaded and tested in Node (see tools/test.js).

const enum CType { Sky, Woods, Swamp, Water, Prehistoric }   // each beats the next
const enum Effect { None, First, Evade, Guard, Rattle, Drain, Recoil, Tired }
const enum ActionKind { Move, Swap, Bandage }
const enum Rarity { Common, Uncommon, Rare, Legendary }

class Move {
    constructor(public name: string, public power: number, public accuracy: number, public effect: Effect) { }

    // Evade and guard moves do no damage and are resolved before attacks.
    isDefend(): boolean {
        return this.effect == Effect.Evade || this.effect == Effect.Guard
    }
}

class Species {   // fixed data
    constructor(public id: string, public name: string, public shortName: string, public ctype: CType,
        public rarity: Rarity, public hp: number, public speed: number, public moves: Move[]) { }
}

namespace Rules {
    export const TYPE_COUNT = 5
    export const STRONG = 1.5
    export const WEAK = 0.75
    export const RATTLED = 0.75
    export const GUARDED = 0.5
    // Every hit is this much harder than its power, so battles stay short
    export const HIT = 1.5

    export const BANDAGES = 2
    export const BANDAGE_HEAL = 40

    export const TEAM_SIZE = 3
    export const TEAM_BUDGET = 7
    const RARITY_POINTS = [1, 2, 3, 4]

    export const TYPE_NAMES = ["Sky", "Woods", "Swamp", "Water", "Prehistoric"]
    export const RARITY_NAMES = ["Common", "Uncommon", "Rare", "Legendary"]

    // Sky -> Woods -> Swamp -> Water -> Prehistoric -> Sky
    export function beats(attacker: CType, target: CType): boolean {
        return (attacker + 1) % TYPE_COUNT == target
    }

    export function multiplier(attacker: CType, target: CType): number {
        if (beats(attacker, target)) return STRONG
        if (beats(target, attacker)) return WEAK
        return 1
    }

    // Rounds to the nearest whole number, halves up. The small nudge keeps
    // values such as 13.5 from landing just below the half.
    export function round(x: number): number {
        return Math.floor(x + 0.5 + 1e-9)
    }

    export function damage(power: number, mult: number, rattled: boolean, guarding: boolean): number {
        let d = power * mult * HIT
        if (rattled) d *= RATTLED
        if (guarding) d *= GUARDED
        return round(d)
    }

    export function points(r: Rarity): number {
        return RARITY_POINTS[r]
    }

    export function teamCost(team: Species[]): number {
        let cost = 0
        for (const s of team) cost += points(s.rarity)
        return cost
    }

    // True if a full legal team can still be made from `team` plus more
    // picks from `roster` (no repeats, within the budget).
    export function canComplete(team: Species[], roster: Species[]): boolean {
        const left = TEAM_SIZE - team.length
        if (left < 0) return false
        let budget = TEAM_BUDGET - teamCost(team)
        if (budget < 0) return false
        // the cheapest `left` cryptids not already on the team
        const costs: number[] = []
        for (const s of roster) {
            if (team.indexOf(s) < 0) costs.push(points(s.rarity))
        }
        if (costs.length < left) return false
        costs.sort((a, b) => a - b)
        for (let i = 0; i < left; i++) budget -= costs[i]
        return budget >= 0
    }

    // True if `s` can be added to `team` and the team can still be finished.
    export function canAdd(team: Species[], s: Species, roster: Species[]): boolean {
        if (team.length >= TEAM_SIZE || team.indexOf(s) >= 0) return false
        const next = team.slice(0)
        next.push(s)
        return canComplete(next, roster)
    }

    export function isLegalTeam(team: Species[]): boolean {
        if (team.length != TEAM_SIZE) return false
        for (let i = 0; i < team.length; i++)
            for (let j = i + 1; j < team.length; j++)
                if (team[i] == team[j]) return false
        return teamCost(team) <= TEAM_BUDGET
    }
}
