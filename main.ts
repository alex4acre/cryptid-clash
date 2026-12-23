// Cryptid Clash: title, team selection, battle loop and winner screen.
//
// Two players share one device, or have a controller each. Each picks a team of
// three cryptids, then every round both secretly choose an action and watch the
// round play out. With two controllers they choose at the same time (pick.ts).
// Rules live in engine.ts; this file only shows them.

// ---------------------------------------------------------------- title
let together = false            // a controller each, so nobody passes the device

function titleScreen() {
    Tunes.play(Tunes.TITLE)
    const items = ["1 Controller", "2 Controllers", "How to Play"]
    let cur = 0
    const showTitle = function () {
        UI.show(function (img: Image) {
            img.fill(UI.BLACK)
            for (let i = 0; i < 24; i++) img.setPixel((i * 41 + 7) % 160, (i * 29 + 3) % 60, i % 4 == 0 ? UI.MAUVE : UI.DARK)
            UI.bigCenter(img, "CRYPTID", 8, UI.GREEN, UI.DARK)
            UI.bigCenter(img, "CLASH", 28, UI.ORANGE, UI.DARK)
            img.drawTransparentImage(Art.THUNDERBIRD, 2, 52)
            img.drawTransparentImage(UI.flipped(Art.BIGFOOT), 124, 52)
            for (let i = 0; i < items.length; i++) {
                const y = 56 + i * 12
                UI.text(img, items[i], 45, y, cur == i ? UI.YELLOW : UI.WHITE)
                if (cur == i) UI.text(img, ">", 37, y, UI.YELLOW)
            }
            UI.center(img, cur == 0 ? "Pass it to each other" : cur == 1 ? "Pick at the same time" : "Learn the rules", 100, UI.MAUVE)
            UI.center(img, "Arrows + A to choose", 110, UI.DARK)
        })
    }
    showTitle()
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.UP || k == Input.DOWN) {
            cur = (cur + (k == Input.DOWN ? 1 : 2)) % 3
            Sfx.move()
        } else if (k == Input.A) {
            Sfx.confirm()
            together = cur == 1
            if (cur == 0 || cur == 1 && Pick.join()) return
            if (cur == 2) howToPlay()
            showTitle()
            Input.settle()
        }
    }
}

function howToPlay() {
    const pages = [
        ["THE TEAMS", "Each player picks 3 cryptids. Rare ones are tougher but cost more points. A team can spend 7 points."],
        ["EACH ROUND", "Both players secretly choose: a MOVE, a SWAP, or a BANDAGE (+40 HP, 2 per battle). Then pass the device."],
        ["NO PEEKING!", "When the pass screen comes up, hand over the device. The other player holds A to start their turn."],
        ["2 PLAYERS", "With 2 controllers, push a direction to pick a move. Hold B and push up for a bandage, or left or right to swap. It stays secret!"],
        ["TYPES", "Sky beats Woods. Woods beats Swamp. Swamp beats Water. Water beats Prehistoric. Prehistoric beats Sky."],
        ["WINNING", "Knock out all 3 of the other team's cryptids to win. Swapping and bandages use your turn."]
    ]
    let page = 0
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.bigCenter(img, pages[page][0], 6, UI.YELLOW, UI.DARK)
        const lines = UI.wrap(pages[page][1], 24)
        for (let i = 0; i < lines.length; i++) UI.text(img, lines[i], 8, 32 + i * 11, UI.WHITE)
        if (page == 4) {
            const order = [CType.Sky, CType.Woods, CType.Swamp, CType.Water, CType.Prehistoric]
            for (let i = 0; i < 5; i++) {
                img.drawTransparentImage(Art.typeIcon(order[i]), 22 + i * 26, 96)
                if (i < 4) UI.text(img, ">", 33 + i * 26, 96, UI.MAUVE)
            }
        }
        UI.text(img, (page + 1) + "/" + pages.length, 4, 110, UI.DARK)
        UI.text(img, "A: next  B: back", 60, 110, UI.MAUVE)
    })
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.A || k == Input.RIGHT) {
            Sfx.move()
            page++
            if (page >= pages.length) return
        } else if (k == Input.B || k == Input.LEFT) {
            Sfx.back()
            if (page == 0) return
            page--
        }
    }
}

// ---------------------------------------------------------------- teams
function pickTeam(p: number): Species[] {
    if (together) Input.who = p
    const team = chooseTeam(p)
    Input.who = -1
    return team
}

function chooseTeam(p: number): Species[] {
    const roster = Data.roster()
    const team: Species[] = []
    let cur = 0
    let ready = false
    const COLS = 7

    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.text(img, "PLAYER " + (p + 1) + ": PICK 3", 3, 2, UI.YELLOW)
        const left = Rules.TEAM_BUDGET - Rules.teamCost(team)
        UI.text(img, left + " pts", 130, 2, UI.WHITE)
        for (let i = 0; i < roster.length; i++) {
            const s = roster[i]
            const x = 3 + (i % COLS) * 22
            const y = 11 + Math.idiv(i, COLS) * 18
            const picked = team.indexOf(s)
            const ok = picked >= 0 || Rules.canAdd(team, s, roster)
            img.fillRect(x, y, 20, 18, picked >= 0 ? UI.DARK : UI.BLACK)
            const icon = Art.icon(s.id)
            img.drawTransparentImage(ok ? icon : UI.dimmed(icon), x + 2, y + 1)
            if (picked >= 0) UI.text(img, "" + (picked + 1), x + 15, y + 10, UI.YELLOW)
            if (i == cur) img.drawRect(x, y, 20, 18, UI.blink() || ready ? UI.YELLOW : UI.ORANGE)
        }
        // details of the cryptid under the cursor
        const s = roster[cur]
        img.drawLine(0, 65, 159, 65, UI.DARK)
        UI.text(img, s.name, 3, 67, UI.WHITE)
        img.drawTransparentImage(Art.typeIcon(s.ctype), 149, 67)
        UI.text(img, Rules.TYPE_NAMES[s.ctype] + ", " + Rules.RARITY_NAMES[s.rarity], 3, 76, UI.typeColor(s.ctype))
        const pts = Rules.points(s.rarity)
        UI.text(img, "HP " + s.hp + "  Speed " + s.speed + "  " + pts + (pts > 1 ? " pts" : " pt"), 3, 85, UI.TAN)
        UI.text(img, pad(s.moves[0].name) + " " + s.moves[1].name, 3, 93, UI.MAUVE)
        UI.text(img, pad(s.moves[2].name) + " " + s.moves[3].name, 3, 101, UI.MAUVE)
        img.drawLine(0, 110, 159, 110, UI.DARK)
        let hint = "A: pick   B: undo"
        let c = UI.WHITE
        if (ready) { hint = "Ready? A: yes  B: change"; c = UI.YELLOW }
        else if (team.indexOf(s) >= 0) { hint = "On your team. B: undo"; c = UI.CYAN }
        else if (!Rules.canAdd(team, s, roster)) { hint = "Not enough points left"; c = UI.RED }
        UI.text(img, hint, 3, 112, c)
    })

    Input.settle()
    while (true) {
        const k = Input.next()
        if (ready) {
            if (k == Input.A) {
                Sfx.confirm()
                Input.settle()
                return team
            } else if (k == Input.B) {
                team.pop()
                ready = false
                Sfx.back()
            }
            continue
        }
        if (k == Input.LEFT) { cur = (cur + roster.length - 1) % roster.length; Sfx.move() }
        else if (k == Input.RIGHT) { cur = (cur + 1) % roster.length; Sfx.move() }
        else if (k == Input.UP || k == Input.DOWN) {
            const rows = Math.idiv(roster.length + COLS - 1, COLS)
            const col = cur % COLS
            let row = Math.idiv(cur, COLS)
            do { row = (row + (k == Input.DOWN ? 1 : rows - 1)) % rows } while (row * COLS + col >= roster.length)
            cur = row * COLS + col
            Sfx.move()
        }
        else if (k == Input.A) {
            const s = roster[cur]
            if (Rules.canAdd(team, s, roster)) {
                team.push(s)
                Sfx.confirm()
                if (team.length == Rules.TEAM_SIZE) ready = true
            } else Sfx.error()
        } else if (k == Input.B) {
            if (team.length > 0) { team.pop(); Sfx.back() }
        }
    }
}

function pad(s: string): string {
    while (s.length < 12) s += " "
    return s
}

function reveal(teams: Species[][]) {
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.center(img, "THE TEAMS", 2, UI.YELLOW)
        img.drawLine(80, 12, 80, 100, UI.DARK)
        for (let p = 0; p < 2; p++) {
            const x0 = p * 80
            UI.text(img, "PLAYER " + (p + 1), x0 + 16, 13, UI.WHITE)
            for (let i = 0; i < 3; i++) {
                const s = teams[p][i]
                const y = 23 + i * 26
                img.drawTransparentImage(Art.icon(s.id), x0 + 32, y)
                UI.text(img, s.shortName, x0 + 40 - s.shortName.length * 3, y + 17, UI.typeColor(s.ctype))
            }
        }
        UI.center(img, "A: let's battle!", 108, UI.blink() ? UI.YELLOW : UI.ORANGE)
    })
    Input.waitA()
    Sfx.confirm()
}

// ---------------------------------------------------------------- hand-over screens

// Hides everything until the next player holds A. Holding (rather than
// pressing) means mashing A from the last menu can't get past it.
function passScreen(p: number) {
    let progress = 0
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.center(img, "Pass the device to", 22, UI.WHITE)
        UI.bigCenter(img, "PLAYER " + (p + 1), 36, p == 0 ? UI.CYAN : UI.ORANGE, UI.DARK)
        UI.center(img, "No peeking!", 62, UI.MAUVE)
        UI.center(img, "Player " + (p + 1) + ": hold A", 86, UI.YELLOW)
        img.drawRect(40, 98, 80, 7, UI.WHITE)
        if (progress > 0) img.fillRect(41, 99, Math.idiv(78 * progress, 100), 5, UI.GREEN)
    })
    Input.settle()
    pause(400)
    while (true) {
        pauseUntil(() => (Input.state() & Input.A) == 0)
        pauseUntil(() => (Input.state() & Input.A) != 0)
        const start = game.runtime()
        while ((Input.state() & Input.A) && game.runtime() - start < 700) {
            progress = Math.idiv((game.runtime() - start) * 100, 700)
            pause(15)
        }
        if (Input.state() & Input.A) break
        progress = 0
    }
    progress = 100
    Sfx.move()
    Input.settle()
}

function bothLook() {
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.bigCenter(img, "BOTH", 30, UI.YELLOW, UI.DARK)
        UI.bigCenter(img, "LOOK!", 50, UI.YELLOW, UI.DARK)
        UI.center(img, "A: watch the round", 90, UI.blink() ? UI.WHITE : UI.MAUVE)
    })
    Input.waitA()
}

// ---------------------------------------------------------------- action menus

function confirm(question: string, detail: string): boolean {
    View.panel = function (img: Image) {
        UI.text(img, question, 6, 84, UI.WHITE)
        if (detail != "") UI.text(img, detail, 6, 94, UI.TAN)
        UI.text(img, "A: yes      B: no", 6, 108, UI.YELLOW)
    }
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.A) return true
        if (k == Input.B) { Sfx.back(); return false }
    }
}

function chooseAction(b: Battle, p: number): BattleAction {
    View.viewer = p
    UI.show(View.paint)
    const f = b.active(p)
    const labels = ["MOVE", "SWAP", "BANDAGE x" + b.sides[p].bandages]
    const xs = [12, 54, 96]
    let cur = 0
    const swapProblem = function (): string {
        for (let i = 0; i < 3; i++) if (b.swapProblem(p, i) == "") return ""
        return "No one to swap in"
    }
    const problems = [function () { return "" }, swapProblem, function () { return b.bandageProblem(p) }]
    const paintMain = function (img: Image) {
        UI.text(img, Battle.label(p) + "'s turn", 6, 82, UI.YELLOW)
        UI.text(img, "What will " + f.species.shortName + " do?", 6, 91, UI.WHITE)
        for (let i = 0; i < 3; i++) {
            const bad = problems[i]() != ""
            UI.text(img, labels[i], xs[i], 100, bad ? UI.DARK : UI.WHITE)
        }
        UI.text(img, ">", xs[cur] - 7, 100, UI.YELLOW)
        const why = problems[cur]()
        if (why != "") UI.text(img, why, 6, 109, UI.RED)
    }
    while (true) {
        View.panel = paintMain
        Input.settle()
        const k = Input.next()
        if (k == Input.LEFT) { cur = (cur + 2) % 3; Sfx.move() }
        else if (k == Input.RIGHT) { cur = (cur + 1) % 3; Sfx.move() }
        else if (k == Input.A) {
            let a: BattleAction = null
            if (problems[cur]() != "") { Sfx.error(); continue }
            Sfx.move()
            if (cur == 0) a = moveMenu(b, p)
            else if (cur == 1) a = teamMenu(b, p, false)
            else if (confirm("Use a bandage?", f.species.shortName + " gets up to 40 HP")) a = new BattleAction(ActionKind.Bandage, 0)
            if (a) {
                Sfx.confirm()
                View.panel = null
                View.note("Locked in!")
                Input.settle()
                return a
            }
        }
    }
}

function moveMenu(b: Battle, p: number): BattleAction {
    const f = b.active(p)
    const t = b.active(1 - p)
    let cur = 0
    const paint = function (img: Image) {
        for (let i = 0; i < 4; i++) {
            const x = i % 2 == 0 ? 8 : 87
            const y = 82 + (i >> 1) * 9
            UI.text(img, f.species.moves[i].name, x, y, b.moveProblem(p, i) == "" ? UI.WHITE : UI.DARK)
            if (i == cur) UI.text(img, ">", x - 7, y, UI.YELLOW)
        }
        const m = f.species.moves[cur]
        if (m.isDefend()) UI.text(img, "Defend", 6, 100, UI.TAN)
        else {
            UI.text(img, "Pow " + m.power + " Hit " + m.accuracy + "%", 6, 100, UI.TAN)
            const mult = Rules.multiplier(f.species.ctype, t.species.ctype)
            if (mult > 1) UI.text(img, "STRONG", 118, 100, UI.GREEN)
            else if (mult < 1) UI.text(img, "WEAK", 130, 100, UI.ORANGE)
        }
        const why = b.moveProblem(p, cur)
        if (why != "") UI.text(img, why, 6, 109, UI.RED)
        else UI.text(img, Data.effectText(m.effect), 6, 109, UI.CYAN)
    }
    while (true) {
        View.panel = paint
        Input.settle()
        const k = Input.next()
        if (k == Input.LEFT || k == Input.RIGHT) { cur ^= 1; Sfx.move() }
        else if (k == Input.UP || k == Input.DOWN) { cur ^= 2; Sfx.move() }
        else if (k == Input.B) { Sfx.back(); return null }
        else if (k == Input.A) {
            if (b.moveProblem(p, cur) != "") { Sfx.error(); continue }
            if (confirm("Use " + f.species.moves[cur].name + "?", "")) return new BattleAction(ActionKind.Move, cur)
        }
    }
}

// The team list: for a swap (B goes back) or, with `forced`, to replace a
// knocked-out cryptid (it can't be skipped).
function teamMenu(b: Battle, p: number, forced: boolean): BattleAction {
    const side = b.sides[p]
    let cur = 0
    const problem = function (i: number): string {
        if (forced) return side.team[i].isOut() ? "Knocked out" : ""
        return b.swapProblem(p, i)
    }
    if (forced) while (problem(cur) != "") cur++
    const paint = function (img: Image) {
        for (let i = 0; i < 3; i++) {
            const f = side.team[i]
            const y = 82 + i * 9
            const ok = problem(i) == ""
            UI.text(img, f.species.shortName, 12, y, ok ? UI.WHITE : UI.DARK)
            UI.text(img, f.hp + "/" + f.species.hp, 92, y, ok ? UI.TAN : UI.DARK)
            img.drawTransparentImage(Art.typeIcon(f.species.ctype), 146, y)
            if (i == side.active && !forced) UI.text(img, "*", 82, y, UI.CYAN)
            if (i == cur) UI.text(img, ">", 5, y, UI.YELLOW)
        }
        const why = problem(cur)
        if (forced) UI.text(img, Battle.label(p) + ": who goes in next?", 6, 109, UI.YELLOW)
        else if (why != "") UI.text(img, why, 6, 109, UI.RED)
        else UI.text(img, "Swapping uses your turn", 6, 109, UI.CYAN)
    }
    while (true) {
        View.panel = paint
        Input.settle()
        const k = Input.next()
        if (k == Input.UP) { cur = (cur + 2) % 3; Sfx.move() }
        else if (k == Input.DOWN) { cur = (cur + 1) % 3; Sfx.move() }
        else if (k == Input.B && !forced) { Sfx.back(); return null }
        else if (k == Input.A) {
            if (problem(cur) != "") { Sfx.error(); continue }
            if (forced) { Sfx.confirm(); return new BattleAction(ActionKind.Swap, cur) }
            if (confirm("Swap in " + side.team[cur].species.shortName + "?", "")) return new BattleAction(ActionKind.Swap, cur)
        }
    }
}

// ---------------------------------------------------------------- playback

function waitMore() {
    View.more = true
    Input.waitA()
    View.more = false
}

function animate(ms: number, step: (t: number) => void) {
    const start = game.runtime()
    while (true) {
        const t = Math.min(1, (game.runtime() - start) / ms)
        step(t)
        if (t >= 1) break
        pause(15)
    }
}

function towardOpponent(p: number): number {
    return p == View.viewer ? 1 : -1
}

function slideOut(p: number) {
    const dir = -towardOpponent(p)
    animate(250, function (t: number) { View.dx[p] = Math.round(dir * 60 * t) })
    View.hidden[p] = true
    View.dx[p] = 0
}

function slideIn(p: number) {
    const dir = -towardOpponent(p)
    View.hidden[p] = false
    Sfx.swap()
    animate(250, function (t: number) { View.dx[p] = Math.round(dir * 60 * (1 - t)) })
}

function lunge(p: number) {
    const dir = towardOpponent(p)
    animate(220, function (t: number) {
        const k = t < 0.5 ? t * 2 : (1 - t) * 2
        View.dx[p] = Math.round(dir * 10 * k)
        View.dy[p] = Math.round(-dir * 6 * k)
    })
}

function hpTo(p: number, value: number) {
    const s = View.slot[p]
    while (View.hp[p][s] != value) {
        const diff = value - View.hp[p][s]
        const step = Math.max(1, Math.idiv(Math.abs(diff) + 5, 6))
        View.hp[p][s] += diff > 0 ? Math.min(step, diff) : -Math.min(step, -diff)
        pause(30)
    }
}

function play(evs: BattleEvent[]) {
    for (const e of evs) {
        const p = e.player
        switch (e.kind) {
            case EvKind.Swap:
                View.note(e.text)
                slideOut(p)
                View.slot[p] = e.value
                slideIn(p)
                waitMore()
                break
            case EvKind.Use:
                View.note(e.text)
                lunge(p)
                waitMore()
                break
            case EvKind.Defend:
                View.note(e.text)
                Sfx.defend()
                View.flash[p] = true
                pause(500)
                View.flash[p] = false
                waitMore()
                break
            case EvKind.Miss:
                View.note(e.text)
                Sfx.miss()
                animate(260, function (t: number) {
                    View.dy[p] = -Math.round(10 * (t < 0.5 ? t * 2 : (1 - t) * 2))
                })
                waitMore()
                break
            case EvKind.Hp: {
                View.note(e.text)
                const before = View.hp[p][View.slot[p]]
                if (e.value < before) {
                    if (e.text.indexOf("Big hit") == 0) Sfx.bigHit(); else Sfx.hit()
                    View.flash[p] = true
                    animate(300, function (t: number) {
                        View.dx[p] = Math.round(Math.sin(t * 25) * 3)
                    })
                    View.dx[p] = 0
                    View.flash[p] = false
                } else Sfx.heal()
                hpTo(p, e.value)
                waitMore()
                break
            }
            case EvKind.Knockout:
                View.note(e.text)
                Sfx.knockout()
                animate(700, function (t: number) { View.dy[p] = Math.round(40 * t * t) })
                View.hidden[p] = true
                View.dy[p] = 0
                waitMore()
                break
            case EvKind.Bandage:
                View.bandages[p] = e.value
                View.note(e.text)
                waitMore()
                break
            case EvKind.Win:
                Tunes.play(Tunes.FANFARE)
                View.note(e.text)
                waitMore()
                break
            default:
                View.note(e.text)
                waitMore()
        }
    }
}

// ---------------------------------------------------------------- battle

const RESULT_REMATCH = 0
const RESULT_NEW_TEAMS = 1
const RESULT_TITLE = 2

function runBattle(teams: Species[][], rematch: boolean): number {
    const b = new Battle(teams[0], teams[1], randint(1, 2000000000))
    b.firstPicker = 1                  // Player 2 holds the device after picking a team
    if (rematch && !together) passScreen(1)
    View.sync(b)
    View.viewer = together ? 0 : 1
    UI.show(View.paint)
    Tunes.play(Tunes.BATTLE)
    View.hidden[0] = true
    View.hidden[1] = true
    for (const p of [0, 1]) {
        View.note(Battle.label(p) + " sends out " + b.active(p).species.shortName + "!")
        slideIn(p)
        waitMore()
    }

    while (b.winner < 0) {
        const first = b.firstPicker
        const second = 1 - first
        let acts: BattleAction[] = [null, null]
        View.sync(b)
        if (together) acts = Pick.both(b)
        else {
            acts[first] = chooseAction(b, first)
            passScreen(second)
            acts[second] = chooseAction(b, second)
            bothLook()
            View.viewer = second
        }
        View.panel = null
        View.lines = []
        UI.show(View.paint)
        play(b.resolveRound(acts[0], acts[1]))
        if (b.winner >= 0) break
        // knocked-out cryptids are replaced openly, next round's first picker first
        for (const p of [b.firstPicker, 1 - b.firstPicker]) {
            if (!b.needsReplacement(p)) continue
            if (together) Input.who = p
            const a = teamMenu(b, p, true)
            Input.who = -1
            b.replaceKnockedOut(p, a.index)
            View.slot[p] = a.index
            View.panel = null
            View.note(Battle.label(p) + " sends out " + b.active(p).species.shortName + "!")
            slideIn(p)
            waitMore()
        }
    }
    return winnerScreen(b)
}

function winnerScreen(b: Battle): number {
    const w = b.winner
    const items = ["Rematch", "New Teams", "Title"]
    const xs = [8, 62, 126]
    let cur = 0
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        for (let i = 0; i < 24; i++) img.setPixel((i * 41 + 7) % 160, (i * 29 + 3) % 40, UI.blink() == (i % 2 == 0) ? UI.YELLOW : UI.DARK)
        UI.bigCenter(img, "PLAYER " + (w + 1), 8, w == 0 ? UI.CYAN : UI.ORANGE, UI.DARK)
        UI.bigCenter(img, "WINS!", 26, UI.YELLOW, UI.DARK)
        const team = b.sides[w].team
        for (let i = 0; i < 3; i++) {
            const s = team[i].species
            img.drawTransparentImage(team[i].isOut() ? UI.dimmed(Art.sprite(s.id)) : Art.sprite(s.id), 16 + i * 48, 50)
        }
        UI.center(img, "in " + (b.round - 1) + " rounds", 86, UI.MAUVE)
        for (let i = 0; i < 3; i++) UI.text(img, items[i], xs[i], 104, cur == i ? UI.YELLOW : UI.WHITE)
        UI.text(img, ">", xs[cur] - 7, 104, UI.YELLOW)
    })
    pause(600)
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.LEFT) { cur = (cur + 2) % 3; Sfx.move() }
        else if (k == Input.RIGHT) { cur = (cur + 1) % 3; Sfx.move() }
        else if (k == Input.A) { Sfx.confirm(); return cur }
    }
}

// ---------------------------------------------------------------- main loop

control.runInParallel(function () {
    while (true) {
        titleScreen()
        let teams: Species[][] = null
        let firstTeam = 0               // with two controllers, who picks a team first takes turns
        let result = RESULT_NEW_TEAMS
        while (result != RESULT_TITLE) {
            if (result == RESULT_NEW_TEAMS) {
                Tunes.play(Tunes.TITLE)
                teams = [null, null]
                teams[firstTeam] = pickTeam(firstTeam)
                if (!together) passScreen(1)
                teams[1 - firstTeam] = pickTeam(1 - firstTeam)
                if (together) firstTeam = 1 - firstTeam
                reveal(teams)
            }
            result = runBattle(teams, result == RESULT_REMATCH)
        }
    }
})
