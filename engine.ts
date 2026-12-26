// Cryptid Clash: the battle engine (DESIGN.md section 3).
//
// No Arcade features here. The engine takes the battle and both players'
// actions, updates the battle, and returns a list of events. The screen code
// plays those events back. Random numbers come from the battle's own seeded
// generator so that tests repeat exactly.

class Rng {
    s: number
    constructor(seed: number) {
        this.s = seed | 0
        if (this.s == 0) this.s = 0x2545F491
    }
    // xorshift32
    next(): number {
        let x = this.s
        x ^= x << 13
        x ^= x >>> 17
        x ^= x << 5
        this.s = x | 0
        return x >>> 0
    }
    int(n: number): number {     // 0 .. n-1
        return this.next() % n
    }
    chance(percent: number): boolean {
        return this.int(100) < percent
    }
}

class Fighter {   // one cryptid in a battle
    hp: number
    rattled: boolean
    tiredMove: number            // move index that can't be chosen this round, or -1
    defendedLastRound: boolean   // used an evade or guard move last round
    constructor(public species: Species) {
        this.hp = species.hp
        this.rattled = false
        this.tiredMove = -1
        this.defendedLastRound = false
    }
    isOut(): boolean { return this.hp <= 0 }
    clearStatus() {
        this.rattled = false
        this.tiredMove = -1
        this.defendedLastRound = false
    }
}

class BattleAction {
    constructor(public kind: ActionKind, public index: number) { }   // index: move or team slot
}

const enum EvKind {
    Text,       // a message
    Swap,       // player's active slot changes to value
    Use,        // player's cryptid uses a move (value = move index)
    Defend,     // player's cryptid gets ready to evade or guard
    Miss,       // an attack on player's cryptid misses
    Hp,         // player's active cryptid now has value HP
    Knockout,   // player's active cryptid is knocked out
    Win,        // player wins
    Bandage     // player uses a bandage (value = bandages left)
}

class BattleEvent {
    constructor(public kind: EvKind, public player: number, public value: number, public text: string) { }
}

class Side {
    team: Fighter[]
    active: number
    bandages: number
    constructor(species: Species[]) {
        this.team = []
        for (const s of species) this.team.push(new Fighter(s))
        this.active = 0
        this.bandages = Rules.BANDAGES
    }
    fighter(): Fighter { return this.team[this.active] }
    alive(): number {
        let n = 0
        for (const f of this.team) if (!f.isOut()) n++
        return n
    }
}

class Battle {
    sides: Side[]
    rng: Rng
    round: number
    firstPicker: number      // the player who picks first this round
    winner: number           // -1 while the battle goes on

    constructor(teamA: Species[], teamB: Species[], seed: number) {
        this.sides = [new Side(teamA), new Side(teamB)]
        this.rng = new Rng(seed)
        this.round = 1
        this.firstPicker = 0
        this.winner = -1
    }

    active(p: number): Fighter { return this.sides[p].fighter() }

    // "P1" and "P2", or "CPU" for player 2 against the computer (Battle.vsCpu)
    static label(p: number): string { return p == 1 && Battle.vsCpu ? "CPU" : "P" + (p + 1) }
    static vsCpu = false

    name(p: number, f: Fighter): string {
        return Battle.label(p) + " " + f.species.shortName
    }

    // ------------------------------------------------------------ legality
    // Each returns "" if the action is allowed, or a short reason why not.

    moveProblem(p: number, i: number): string {
        const f = this.active(p)
        if (f.isOut()) return "Knocked out"
        if (i < 0 || i >= f.species.moves.length) return "No such move"
        if (i == f.tiredMove) return "Too tired this round"
        if (f.species.moves[i].isDefend() && f.defendedLastRound) return "Can't defend 2 in a row"
        return ""
    }

    swapProblem(p: number, slot: number): string {
        const side = this.sides[p]
        if (slot < 0 || slot >= side.team.length) return "No such cryptid"
        if (slot == side.active) return "Already in battle"
        if (side.team[slot].isOut()) return "Knocked out"
        return ""
    }

    bandageProblem(p: number): string {
        const side = this.sides[p]
        const f = side.fighter()
        if (side.bandages <= 0) return "No bandages left"
        if (f.hp >= f.species.hp) return "Already at full HP"
        return ""
    }

    problem(p: number, a: BattleAction): string {
        if (this.winner >= 0) return "The battle is over"
        if (this.active(p).isOut()) return "Choose a replacement"
        if (a.kind == ActionKind.Move) return this.moveProblem(p, a.index)
        if (a.kind == ActionKind.Swap) return this.swapProblem(p, a.index)
        return this.bandageProblem(p)
    }

    legalActions(p: number): BattleAction[] {
        const out: BattleAction[] = []
        const candidates: BattleAction[] = []
        for (let i = 0; i < this.active(p).species.moves.length; i++) candidates.push(new BattleAction(ActionKind.Move, i))
        for (let i = 0; i < this.sides[p].team.length; i++) candidates.push(new BattleAction(ActionKind.Swap, i))
        candidates.push(new BattleAction(ActionKind.Bandage, 0))
        for (const a of candidates) if (this.problem(p, a) == "") out.push(a)
        return out
    }

    // ------------------------------------------------------------ knockouts

    needsReplacement(p: number): boolean {
        return this.winner < 0 && this.active(p).isOut() && this.sides[p].alive() > 0
    }

    // Free and open; happens between rounds.
    replaceKnockedOut(p: number, slot: number): void {
        const side = this.sides[p]
        if (!this.needsReplacement(p)) return
        if (slot < 0 || slot >= side.team.length || side.team[slot].isOut()) return
        side.active = slot
        side.team[slot].clearStatus()
    }

    // ------------------------------------------------------------ a round

    resolveRound(a: BattleAction, b: BattleAction): BattleEvent[] {
        const ev: BattleEvent[] = []
        if (this.winner >= 0) return ev
        const acts = [a, b]
        for (let p = 0; p < 2; p++) {
            if (this.problem(p, acts[p]) != "") {
                // An illegal action should never get here; fall back to the first legal one.
                acts[p] = this.legalActions(p)[0]
            }
        }
        const guarding = [false, false]
        const evading = [false, false]

        // 1. Swaps
        for (let p = 0; p < 2; p++) {
            if (acts[p].kind != ActionKind.Swap) continue
            const side = this.sides[p]
            const out = side.fighter()
            out.clearStatus()
            side.active = acts[p].index
            const inn = side.fighter()
            inn.clearStatus()
            ev.push(new BattleEvent(EvKind.Swap, p, side.active,
                this.name(p, out) + " comes back. Go, " + inn.species.shortName + "!"))
        }

        // 2. Bandages
        for (let p = 0; p < 2; p++) {
            if (acts[p].kind != ActionKind.Bandage) continue
            const side = this.sides[p]
            const f = side.fighter()
            const heal = Math.min(Rules.BANDAGE_HEAL, f.species.hp - f.hp)
            side.bandages--
            f.hp += heal
            ev.push(new BattleEvent(EvKind.Bandage, p, side.bandages, Battle.label(p) + " uses a bandage!"))
            ev.push(new BattleEvent(EvKind.Hp, p, f.hp, f.species.shortName + " gets " + heal + " HP back."))
        }

        // 3. Evade and guard moves
        for (let p = 0; p < 2; p++) {
            if (acts[p].kind != ActionKind.Move) continue
            const f = this.active(p)
            const mv = f.species.moves[acts[p].index]
            if (!mv.isDefend()) continue
            if (mv.effect == Effect.Evade) {
                evading[p] = true
                ev.push(new BattleEvent(EvKind.Defend, p, acts[p].index,
                    this.name(p, f) + " uses " + mv.name + " and gets ready to dodge!"))
            } else {
                guarding[p] = true
                ev.push(new BattleEvent(EvKind.Defend, p, acts[p].index,
                    this.name(p, f) + " uses " + mv.name + " and braces itself!"))
            }
        }

        // 4 and 5. Attacks: `first` moves, then the rest; faster goes first.
        const order: number[] = []
        const prio = [0, 0]
        const speed = [0, 0]
        for (let p = 0; p < 2; p++) {
            if (acts[p].kind != ActionKind.Move) continue
            const f = this.active(p)
            const mv = f.species.moves[acts[p].index]
            if (mv.isDefend()) continue
            order.push(p)
            prio[p] = mv.effect == Effect.First ? 1 : 0
            speed[p] = f.species.speed
        }
        if (order.length == 2) {
            let swap = false
            if (prio[1] != prio[0]) swap = prio[1] > prio[0]
            else if (speed[1] != speed[0]) swap = speed[1] > speed[0]
            else swap = this.rng.int(2) == 1
            if (swap) order.reverse()
        }
        for (const p of order) {
            if (this.winner >= 0) break
            this.attack(p, acts[p].index, guarding, evading, ev)
        }

        // End of round: the tired and defend limits for next round.
        for (let p = 0; p < 2; p++) {
            const f = this.active(p)
            if (acts[p].kind == ActionKind.Move && !f.isOut()) {
                const mv = f.species.moves[acts[p].index]
                f.tiredMove = mv.effect == Effect.Tired ? acts[p].index : -1
                f.defendedLastRound = mv.isDefend()
            } else {
                f.tiredMove = -1
                f.defendedLastRound = false
            }
        }

        this.round++
        this.firstPicker = 1 - this.firstPicker
        return ev
    }

    private attack(p: number, moveIndex: number, guarding: boolean[], evading: boolean[], ev: BattleEvent[]) {
        const q = 1 - p
        const f = this.active(p)
        if (f.isOut()) return                     // knocked out before its attack
        const t = this.active(q)
        const mv = f.species.moves[moveIndex]
        ev.push(new BattleEvent(EvKind.Use, p, moveIndex, this.name(p, f) + " uses " + mv.name + "!"))
        if (t.isOut()) {
            ev.push(new BattleEvent(EvKind.Text, p, 0, "But there's no one to hit!"))
            return
        }

        // Rattle is used up by this attack, hit or miss.
        const rattled = f.rattled
        f.rattled = false

        if (evading[q]) {
            ev.push(new BattleEvent(EvKind.Miss, q, 0, t.species.shortName + " dodges it!"))
            return
        }
        if (!this.rng.chance(mv.accuracy)) {
            ev.push(new BattleEvent(EvKind.Miss, q, 0, "It misses!"))
            return
        }

        const mult = Rules.multiplier(f.species.ctype, t.species.ctype)
        const dmg = Rules.damage(mv.power, mult, rattled, guarding[q])
        const dealt = Math.min(dmg, t.hp)
        t.hp -= dealt
        let msg = ""
        if (mult > 1) msg = "Big hit! "
        else if (mult < 1) msg = "Not much effect... "
        msg += t.species.shortName + " takes " + dealt + "."
        ev.push(new BattleEvent(EvKind.Hp, q, t.hp, msg))

        if (mv.effect == Effect.Rattle && !t.isOut()) {
            t.rattled = true
            ev.push(new BattleEvent(EvKind.Text, q, 0, t.species.shortName + " is rattled!"))
        } else if (mv.effect == Effect.Drain) {
            const heal = Math.min(Rules.round(dealt / 2), f.species.hp - f.hp)
            if (heal > 0) {
                f.hp += heal
                ev.push(new BattleEvent(EvKind.Hp, p, f.hp, f.species.shortName + " drinks up " + heal + " HP."))
            }
        } else if (mv.effect == Effect.Recoil) {
            const r = Math.min(Rules.round(dealt / 4), f.hp)
            if (r > 0) {
                f.hp -= r
                ev.push(new BattleEvent(EvKind.Hp, p, f.hp, f.species.shortName + " is hurt by recoil (" + r + ")."))
            }
        }

        if (t.isOut()) {
            t.clearStatus()
            ev.push(new BattleEvent(EvKind.Knockout, q, 0, this.name(q, t) + " is knocked out and slinks away!"))
        }
        if (f.isOut()) {
            f.clearStatus()
            ev.push(new BattleEvent(EvKind.Knockout, p, 0, this.name(p, f) + " is knocked out and slinks away!"))
        }

        // The attacker wins if both last cryptids fall on the same hit.
        if (this.sides[q].alive() == 0) this.winner = p
        else if (this.sides[p].alive() == 0) this.winner = q
        if (this.winner >= 0) {
            ev.push(new BattleEvent(EvKind.Win, this.winner, 0, "Player " + (this.winner + 1) + " wins!"))
        }
    }
}
