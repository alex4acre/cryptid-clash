// Two controllers: both players choose at the same time on one screen, each
// on their own half. Every button is one choice (see Keys in ui.ts): A, B, L
// and R are the moves, X switches cryptid and Y is a bandage. Then ARE YOU
// SURE? asks for A to confirm or B to cancel. After a switch is confirmed,
// the player points the arrow at the teammate to send in.
//
// Once a player is sure, their half only says READY!, so the choice can't be
// seen. B takes it back until both players are ready.

namespace Pick {
    const COLORS = [UI.CYAN, UI.ORANGE]
    const W = 79                        // width of one player's half

    const MENU = 0
    const SURE = 1
    const SWITCH = 2
    const READY = 3

    class Chooser {
        mode: number
        mate: number                    // which of the two teammates, in SWITCH
        pending: BattleAction           // what ARE YOU SURE? is about (it isn't shown); a switch has index -1
        oops: number                    // when they last tried something not allowed
        oopsText: string
        before: number                  // buttons held last time
        constructor(held: number) {
            this.mode = MENU
            this.mate = 0
            this.pending = null
            this.oops = 0
            this.oopsText = ""
            this.before = held
        }
    }

    // The team slots they could switch to, left one first
    function others(b: Battle, p: number): number[] {
        const slots: number[] = []
        for (let i = 0; i < b.sides[p].team.length; i++) if (i != b.sides[p].active) slots.push(i)
        return slots
    }

    export function switchProblem(b: Battle, p: number): string {
        for (let i = 0; i < 3; i++) if (b.swapProblem(p, i) == "") return ""
        return "No one to switch in"
    }

    // The action a button press in the menu asks for, or null
    function forKey(b: Battle, p: number, k: number): BattleAction {
        for (let i = 0; i < 4; i++) if (k == Keys.move(p, i)) return new BattleAction(ActionKind.Move, i)
        if (k == Keys.swap(p)) return new BattleAction(ActionKind.Swap, -1)
        if (k == Keys.bandage(p)) return new BattleAction(ActionKind.Bandage, 0)
        return null
    }

    function problem(b: Battle, p: number, a: BattleAction): string {
        if (a.kind == ActionKind.Move) return b.moveProblem(p, a.index)
        if (a.kind == ActionKind.Swap) return a.index < 0 ? switchProblem(b, p) : b.swapProblem(p, a.index)
        return b.bandageProblem(p)
    }

    function refuse(c: Chooser, why: string) {
        c.oops = game.runtime()
        c.oopsText = why
        Sfx.error()
    }

    // Handles one new button press for player p.
    function press(b: Battle, p: number, c: Chooser, k: number, acts: BattleAction[]) {
        if (c.mode == MENU) {
            const a = forKey(b, p, k)
            if (!a) return
            const why = problem(b, p, a)
            if (why != "") refuse(c, why)
            else {
                c.pending = a
                c.mode = SURE
                Sfx.move()
            }
        } else if (c.mode == SURE) {
            if (k == Input.A) {
                if (c.pending.kind == ActionKind.Swap) {
                    c.mode = SWITCH
                    c.mate = b.swapProblem(p, others(b, p)[0]) == "" ? 0 : 1
                    Sfx.move()
                } else {
                    acts[p] = c.pending
                    c.mode = READY
                    Sfx.confirm()
                }
            } else if (k == Input.B) {
                c.mode = MENU
                Sfx.back()
            }
        } else if (c.mode == SWITCH) {
            if (k & (Input.LEFT | Input.RIGHT | Input.L | Input.R)) { c.mate = 1 - c.mate; Sfx.move() }
            else if (k == Input.B) { c.mode = MENU; Sfx.back() }
            else if (k == Input.A) {
                const slot = others(b, p)[c.mate]
                const why = b.swapProblem(p, slot)
                if (why != "") refuse(c, why)
                else {
                    acts[p] = new BattleAction(ActionKind.Swap, slot)
                    c.mode = READY
                    Sfx.confirm()
                }
            }
        } else if (k == Input.B) {           // READY: take it back
            acts[p] = null
            c.mode = MENU
            Sfx.back()
        }
    }

    // The first new press in `pressed`, or 0
    function first(pressed: number): number {
        const order = [Input.A, Input.B, Input.L, Input.R, Input.X, Input.Y, Input.UP, Input.DOWN, Input.LEFT, Input.RIGHT]
        for (const k of order) if (pressed & k) return k
        return 0
    }

    // Both players' actions.
    export function both(b: Battle): BattleAction[] {
        const acts: BattleAction[] = [null, null]
        const choosers = [new Chooser(Input.of(0)), new Chooser(Input.of(1))]
        UI.show(function (img: Image) {
            img.fill(UI.BLACK)
            for (let p = 0; p < 2; p++) side(img, b, p, choosers[p])
            img.fillRect(79, 0, 2, 120, UI.DARK)
        })
        while (!acts[0] || !acts[1]) {
            pause(15)
            for (let p = 0; p < 2; p++) {
                const c = choosers[p]
                const now = Input.of(p)
                const k = first(now & ~c.before)
                c.before = now
                if (k) press(b, p, c, k, acts)
            }
        }
        pause(600)
        Input.settle()
        return acts
    }

    // A move's numbers, short enough for half the screen
    export function moveDetail(m: Move): string {
        if (m.effect == Effect.Evade) return "DODGE"
        if (m.effect == Effect.Guard) return "GUARD"
        let tag = ""
        if (m.effect == Effect.First) tag = " FAST"
        else if (m.effect == Effect.Rattle) tag = " SCARE"
        else if (m.effect == Effect.Drain) tag = " HEAL"
        else if (m.effect == Effect.Recoil) tag = " OUCH"
        else if (m.effect == Effect.Tired) tag = " TIRED"
        return "POW " + m.power + " HIT " + m.accuracy + "%" + tag
    }

    function small(img: Image, s: string, x: number, y: number, c: number) {
        const lines = UI.wrap(s.toUpperCase(), 13)
        for (let i = 0; i < lines.length && i < 2; i++) img.print(lines[i], x, y + i * 7, c, image.font5)
    }

    function centerText(img: Image, s: string, x: number, y: number, c: number) {
        UI.text(img, s, x + ((W - s.length * 6) >> 1), y, c)
    }

    // One player's half of the screen
    function side(img: Image, b: Battle, p: number, c: Chooser) {
        const x = p * 81
        const f = b.active(p)
        const s = f.species
        UI.text(img, s.shortName, x + 1, 1, COLORS[p])
        UI.hpBar(img, x + 1, 11, 42, f.hp, s.hp)
        img.print("" + f.hp, x + 46, 10, UI.WHITE, image.font5)
        img.drawTransparentImage(Art.typeIcon(s.ctype), x + 68, 9)
        const mult = Rules.multiplier(s.ctype, b.active(1 - p).species.ctype)
        img.print(mult > 1 ? "HITS HARD" : mult < 1 ? "HITS WEAK" : "EVEN MATCH", x + 1, 17,
            mult > 1 ? UI.GREEN : mult < 1 ? UI.ORANGE : UI.MAUVE, image.font5)

        const wrong = c.oops > 0 && game.runtime() - c.oops < 1200
        let status = "PICK!"
        let statusColor = UI.blink() ? UI.YELLOW : UI.WHITE

        if (c.mode == MENU) {
            for (let i = 0; i < 4; i++) Keys.row(img, x, 25 + i * 12, Keys.move(p, i), s.moves[i].name, b.moveProblem(p, i) == "")
            Keys.row(img, x, 73, Keys.swap(p), "SWITCH", switchProblem(b, p) == "")
            Keys.row(img, x, 85, Keys.bandage(p), "BANDAGE x" + b.sides[p].bandages, b.bandageProblem(p) == "")
            if (wrong) small(img, c.oopsText, x + 1, 97, UI.RED)
            else img.print("PRESS ONE!", x + 1, 98, UI.MAUVE, image.font5)
        } else if (c.mode == SURE) {
            centerText(img, "ARE YOU", x, 36, UI.YELLOW)
            centerText(img, "SURE?", x, 48, UI.YELLOW)
            UI.button(img, x, 70, W, 12, "A: YES", false, true)
            UI.button(img, x, 85, W, 12, "B: CANCEL", false, true)
            status = "SURE?"
        } else if (c.mode == SWITCH) {
            centerText(img, "SWITCH TO", x, 26, UI.WHITE)
            const slots = others(b, p)
            for (let i = 0; i < 2; i++) {
                const mate = b.sides[p].team[slots[i]]
                const cx = x + 20 + i * 39
                const ok = b.swapProblem(p, slots[i]) == ""
                if (i == c.mate) UI.pointer(img, cx, 37, UI.blink() ? UI.YELLOW : UI.ORANGE)
                const icon = Art.icon(mate.species.id)
                img.drawTransparentImage(ok ? icon : UI.dimmed(icon), cx - 8, 43)
                UI.hpBar(img, cx - 15, 61, 30, mate.hp, mate.species.hp)
            }
            const mate = b.sides[p].team[slots[c.mate]]
            centerText(img, mate.species.shortName, x, 68, UI.WHITE)
            const why = b.swapProblem(p, slots[c.mate])
            if (why != "" || wrong) small(img, wrong ? c.oopsText : why, x + 1, 79, UI.RED)
            else img.print(mate.hp + "/" + mate.species.hp + " HP", x + 1, 79, UI.TAN, image.font5)
            img.print("< > A:GO B:BACK", x + 1, 97, UI.MAUVE, image.font5)
        } else {
            UI.text(img, "READY!", x + 22, 50, UI.GREEN)
            img.print("B: UNDO", x + 1, 97, UI.MAUVE, image.font5)
            status = "READY!"
            statusColor = UI.GREEN
        }
        UI.text(img, status, x + 1, 111, statusColor)
    }

    // Both players press A, so each knows which one they are.
    // Returns false if they go back.
    export function join(): boolean {
        const here = [false, false]
        UI.show(function (img: Image) {
            img.fill(UI.BLACK)
            UI.bigCenter(img, "PRESS A!", 8, UI.YELLOW, UI.DARK)
            for (let p = 0; p < 2; p++) {
                const x = p * 80
                img.drawTransparentImage(p ? UI.flipped(Art.BIGFOOT) : Art.THUNDERBIRD, x + 24, 36)
                UI.text(img, "PLAYER " + (p + 1), x + 16, 74, COLORS[p])
                UI.text(img, here[p] ? "READY!" : "...", x + (here[p] ? 22 : 31), 86, here[p] ? UI.GREEN : UI.WHITE)
            }
            UI.center(img, "B: go back", 108, UI.MAUVE)
        })
        Input.settle()
        while (!here[0] || !here[1]) {
            pause(15)
            for (let p = 0; p < 2; p++) {
                const s = Input.of(p)
                if (s & Input.B) {
                    Sfx.back()
                    return false
                }
                if ((s & Input.A) && !here[p]) {
                    here[p] = true
                    Sfx.confirm()
                }
            }
        }
        pause(500)
        return true
    }
}
