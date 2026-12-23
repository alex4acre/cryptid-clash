// Two controllers: both players choose at the same time on one screen. Every
// choice is a single push, and the screen only says that a player is ready,
// so nobody can see what the other one chose.
//
//   direction            a move
//   B + left / right     swap in a teammate     (or L and R)
//   B + up               bandage                (or X)

// MakeCode has no X, L and R buttons, so there these do nothing. Arcade Box
// fills them in for controllers that have them.
namespace ArcadeBox {
    export function has(player: number, button: string): boolean { return false }
    export function held(player: number, button: string): boolean { return false }
}

namespace Pick {
    const X = 64
    const L = 128
    const R = 256
    const DIRECTIONS = Input.UP | Input.DOWN | Input.LEFT | Input.RIGHT
    const COLORS = [UI.CYAN, UI.ORANGE]
    // the direction for each of the four moves
    const WAYS = [Input.UP, Input.LEFT, Input.RIGHT, Input.DOWN]

    function buttons(p: number): number {
        let s = Input.of(p)
        if (ArcadeBox.held(p, "x")) s |= X
        if (ArcadeBox.held(p, "l")) s |= L
        if (ArcadeBox.held(p, "r")) s |= R
        return s
    }

    // The team slots he could swap to, left one first
    function others(b: Battle, p: number): number[] {
        const slots: number[] = []
        for (let i = 0; i < b.sides[p].team.length; i++) if (i != b.sides[p].active) slots.push(i)
        return slots
    }

    // What these new presses choose, or null. B turns directions into the
    // other actions.
    function choice(b: Battle, p: number, pressed: number, held: number): BattleAction {
        const more = (held & Input.B) != 0
        if ((pressed & X) || more && (pressed & Input.UP)) return new BattleAction(ActionKind.Bandage, 0)
        if ((pressed & L) || more && (pressed & Input.LEFT)) return new BattleAction(ActionKind.Swap, others(b, p)[0])
        if ((pressed & R) || more && (pressed & Input.RIGHT)) return new BattleAction(ActionKind.Swap, others(b, p)[1])
        if (more) return null
        for (let i = 0; i < 4; i++) if (pressed & WAYS[i]) return new BattleAction(ActionKind.Move, i)
        return null
    }

    function problem(b: Battle, p: number, a: BattleAction): string {
        if (a.kind == ActionKind.Move) return b.moveProblem(p, a.index)
        if (a.kind == ActionKind.Swap) return b.swapProblem(p, a.index)
        return b.bandageProblem(p)
    }

    // Both players' actions. A player can change their mind until both are ready.
    export function both(b: Battle): BattleAction[] {
        const acts: BattleAction[] = [null, null]
        const oops = [0, 0]             // when a player last tried something not allowed
        const before = [buttons(0), buttons(1)]     // held since the last screen, so not a pick
        UI.show(function (img: Image) {
            img.fill(UI.BLACK)
            for (let p = 0; p < 2; p++) {
                side(img, b, p)
                const wrong = oops[p] > 0 && game.runtime() - oops[p] < 900
                const c = acts[p] ? UI.GREEN : wrong ? UI.RED : UI.blink() ? UI.YELLOW : UI.WHITE
                UI.text(img, acts[p] ? "READY!" : wrong ? "CAN'T DO THAT" : "PICK!", p * 81 + 1, 111, c)
            }
            img.fillRect(79, 0, 2, 120, UI.DARK)
        })
        while (!acts[0] || !acts[1]) {
            pause(15)
            for (let p = 0; p < 2; p++) {
                const now = buttons(p)
                let pressed = now & ~before[p]
                // A stick that rolls around chooses only the first direction it was pushed.
                if (before[p] & DIRECTIONS) pressed &= ~DIRECTIONS
                before[p] = now
                const a = choice(b, p, pressed, now)
                if (!a) continue
                if (problem(b, p, a) != "") {
                    oops[p] = game.runtime()
                    Sfx.error()
                } else {
                    acts[p] = a
                    oops[p] = 0
                    Sfx.confirm()
                }
            }
        }
        pause(600)
        Input.settle()
        return acts
    }

    function arrow(img: Image, x: number, y: number, way: number, c: number) {
        for (let i = 0; i < 3; i++) {
            if (way == Input.UP) img.fillRect(x + 2 - i, y + 1 + i, 1 + i * 2, 1, c)
            else if (way == Input.DOWN) img.fillRect(x + 2 - i, y + 5 - i, 1 + i * 2, 1, c)
            else if (way == Input.LEFT) img.fillRect(x + 1 + i, y + 3 - i, 1, 1 + i * 2, c)
            else img.fillRect(x + 3 - i, y + 3 - i, 1, 1 + i * 2, c)
        }
    }

    function moveDetail(m: Move): string {
        if (m.effect == Effect.Evade) return "DODGE"
        if (m.effect == Effect.Guard) return "GUARD"
        let tag = ""
        if (m.effect == Effect.First) tag = " FAST"
        else if (m.effect == Effect.Rattle) tag = " SCARE"
        else if (m.effect == Effect.Drain) tag = " HEAL"
        else if (m.effect == Effect.Recoil) tag = " OUCH"
        else if (m.effect == Effect.Tired) tag = " TIRED"
        return m.power + " " + m.accuracy + "%" + tag
    }

    // One player's half of the screen
    function side(img: Image, b: Battle, p: number) {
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

        for (let i = 0; i < 4; i++) {
            const y = 25 + i * 14
            const ok = b.moveProblem(p, i) == ""
            arrow(img, x + 1, y, WAYS[i], ok ? UI.YELLOW : UI.DARK)
            UI.text(img, s.moves[i].name, x + 7, y, ok ? UI.WHITE : UI.DARK)
            img.print(moveDetail(s.moves[i]), x + 1, y + 8, ok ? UI.TAN : UI.DARK, image.font5)
        }

        // the teammates and the bandage, with the buttons for them
        img.drawLine(x, 82, x + 78, 82, UI.DARK)
        const slots = others(b, p)
        const keys = ["l", "r", "x"]
        const ways = [Input.LEFT, Input.RIGHT, Input.UP]
        for (let i = 0; i < 3; i++) {
            const left = x + 2 + i * 26
            const a = i < 2 ? new BattleAction(ActionKind.Swap, slots[i]) : new BattleAction(ActionKind.Bandage, 0)
            const ok = problem(b, p, a) == ""
            if (ArcadeBox.has(p, keys[i])) UI.text(img, keys[i].toUpperCase(), left + 7, 84, ok ? UI.YELLOW : UI.DARK)
            else {
                UI.text(img, "B", left + 3, 84, ok ? UI.YELLOW : UI.DARK)
                arrow(img, left + 10, 84, ways[i], ok ? UI.YELLOW : UI.DARK)
            }
            if (i < 2) {
                const icon = Art.icon(b.sides[p].team[slots[i]].species.id)
                img.drawTransparentImage(ok ? icon : UI.dimmed(icon), left + 1, 92)
            } else {
                for (let k = 0; k < b.sides[p].bandages; k++) UI.bandageIcon(img, left + 5 + k * 8, 97)
            }
        }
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
