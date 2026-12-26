// Cryptid Clash: title, team selection, battle loop and winner screen.
//
// Two players share one device, or have a controller each. Each picks a team of
// three cryptids, then every round both secretly choose an action and watch the
// round play out. With two controllers they choose at the same time (pick.ts).
// Rules live in engine.ts; this file only shows them.

// ---------------------------------------------------------------- title
let together = false            // a controller each, so nobody passes the device
let vsCpu = false               // player 2 is the computer (cpu.ts)
let cpuLevel = Cpu.HARD
const cpuRng = new Rng(randint(1, 2000000000))

function titleScreen() {
    Tunes.play(Tunes.TITLE)
    const items = ["vs CPU", "1 Controller", "2 Controllers", "How to Play"]
    const hints = ["Play the computer", "Pass it to each other", "Pick at the same time", "Learn the rules"]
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
                const y = 52 + i * 11
                UI.text(img, items[i], 45, y, cur == i ? UI.YELLOW : UI.WHITE)
                if (cur == i) UI.text(img, ">", 37, y, UI.YELLOW)
            }
            UI.center(img, hints[cur], 100, UI.MAUVE)
            UI.center(img, "Arrows + A to choose", 110, UI.DARK)
        })
    }
    showTitle()
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.UP || k == Input.DOWN) {
            cur = (cur + (k == Input.DOWN ? 1 : items.length - 1)) % items.length
            Sfx.move()
        } else if (k == Input.A) {
            Sfx.confirm()
            vsCpu = cur == 0
            together = cur == 2
            Battle.vsCpu = vsCpu
            if (cur == 0 && chooseLevel() || cur == 1 || cur == 2 && Pick.join()) return
            if (cur == 3) howToPlay()
            showTitle()
            Input.settle()
        }
    }
}

// Easy or Hard. Returns false if they go back.
function chooseLevel(): boolean {
    let cur = cpuLevel
    UI.show(function (img: Image) {
        img.fill(UI.BLACK)
        UI.bigCenter(img, "VS CPU", 8, UI.YELLOW, UI.DARK)
        img.drawTransparentImage(Art.THUNDERBIRD, 8, 34)
        img.drawTransparentImage(UI.flipped(Art.sprite("yeti")), 120, 34)
        for (let i = 0; i < 2; i++) UI.button(img, 46, 40 + i * 18, 68, 14, Cpu.LEVEL_NAMES[i].toUpperCase(), i == cur, true)
        UI.center(img, cur == Cpu.EASY ? "Good for learning" : "Plays to win!", 84, UI.MAUVE)
        UI.center(img, "A: start   B: back", 108, UI.DARK)
    })
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.UP || k == Input.DOWN) { cur = 1 - cur; Sfx.move() }
        else if (k == Input.B) { Sfx.back(); return false }
        else if (k == Input.A) {
            Sfx.confirm()
            cpuLevel = cur
            return true
        }
    }
}

function howToPlay() {
    const pages = [
        ["THE TEAMS", "Each player picks 3 cryptids. Rare ones are tougher but cost more points. A team can spend 7 points."],
        ["EACH ROUND", "Arrows show what a choice does. A, B, L and R are your moves, X switches and Y is a bandage. Then A if you're sure, B to cancel."],
        ["NO PEEKING!", "When the pass screen comes up, hand over the device. The other player holds A to start their turn."],
        ["2 PLAYERS", "With 2 controllers you both pick at the same time. No L, R, X or Y? Highlight a choice and press A."],
        ["TYPES", "Sky beats Woods. Woods beats Swamp. Swamp beats Water. Water beats Prehistoric. Prehistoric beats Sky."],
        ["WINNING", "Knock out all 3 of the other team's cryptids to win. Switching and bandages use your turn."]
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
            const who = p == 1 && vsCpu ? "CPU" : "PLAYER " + (p + 1)
            UI.text(img, who, x0 + 40 - who.length * 3, 13, UI.WHITE)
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

// "Are you sure?", without saying what was chosen. A confirms, B cancels.
function confirm(): boolean {
    View.panel = function (img: Image) {
        UI.center(img, "ARE YOU SURE?", 88, UI.YELLOW)
        UI.button(img, 6, 104, 70, 13, "A: YES", false, true)
        UI.button(img, 84, 104, 70, 13, "B: CANCEL", false, true)
    }
    Input.settle()
    while (true) {
        const k = Input.next()
        if (k == Input.A) return true
        if (k == Input.B) { Sfx.back(); return false }
    }
}

// One player picks with the shared controller. The d-pad highlights a choice
// to show what it does; each button is one choice (see Keys in ui.ts), or A
// picks the highlighted one on a controller without X, Y, L and R. Every
// choice asks ARE YOU SURE?
function chooseAction(b: Battle, p: number): BattleAction {
    View.viewer = p
    UI.show(View.paint)
    const f = b.active(p)
    const s = f.species
    const badges = Keys.direct(-1)
    let cur = 0
    let oops = 0
    let oopsText = ""
    const paintMain = function (img: Image) {
        const why = Pick.choiceProblem(b, p, cur)
        if (oops > 0 && game.runtime() - oops < 1200) img.print(oopsText, 2, 80, UI.RED, image.font5)
        else if (why != "") img.print(why, 2, 80, UI.RED, image.font5)
        else if (cur < 4) {
            const m = s.moves[cur]
            const mult = Rules.multiplier(s.ctype, b.active(1 - p).species.ctype)
            let line = m.isDefend() ? "DEFEND" : "HITS " + Pick.damageNow(b, p, m) + ", " + m.accuracy + "% TO HIT"
            img.print(line, 2, 80, UI.TAN, image.font5)
            if (!m.isDefend() && mult != 1) img.print(mult > 1 ? "STRONG" : "WEAK", mult > 1 ? 122 : 134, 80, mult > 1 ? UI.GREEN : UI.ORANGE, image.font5)
            img.print(Data.effectText(m.effect).toUpperCase(), 2, 86, UI.CYAN, image.font5)
        } else {
            const info = Pick.choiceInfo(b, p, cur)
            img.print(info[0] + ", " + info[1], 2, 80, UI.TAN, image.font5)
            img.print(cur == 4 ? "THEN PICK WHO GOES IN" : "USES YOUR TURN", 2, 86, UI.CYAN, image.font5)
        }
        for (let i = 0; i < 6; i++)
            Keys.row(img, i % 2 == 0 ? 0 : 80, 93 + (i >> 1) * 9, 80, i, Pick.choiceName(b, p, i),
                Pick.choiceProblem(b, p, i) == "", i == cur, badges)
    }
    const refuse = function (why: string) {
        oops = game.runtime()
        oopsText = why.toUpperCase()
        Sfx.error()
    }
    while (true) {
        View.panel = paintMain
        Input.settle()
        const k = Input.next()
        if (k == Input.LEFT || k == Input.RIGHT) { cur ^= 1; Sfx.move(); continue }
        if (k == Input.UP) { cur = (cur + 4) % 6; Sfx.move(); continue }
        if (k == Input.DOWN) { cur = (cur + 2) % 6; Sfx.move(); continue }
        const i = badges ? Keys.choiceFor(k) : k == Input.A ? cur : -1
        if (i < 0) continue
        cur = i
        const why = Pick.choiceProblem(b, p, i)
        if (why != "") { refuse(why); continue }
        Sfx.move()
        if (!confirm()) continue
        const a = i == 4 ? teamMenu(b, p, false) : Pick.choice(i)
        if (a) {
            Sfx.confirm()
            View.panel = null
            View.note("Locked in!")
            Input.settle()
            return a
        }
    }
}

// Choose a teammate: the arrow points at the head of the one you'd send in.
// For a switch (B goes back) or, with `forced`, to replace a knocked-out
// cryptid (it can't be skipped).
function teamMenu(b: Battle, p: number, forced: boolean): BattleAction {
    const side = b.sides[p]
    const problem = function (i: number): string {
        if (forced) return side.team[i].isOut() ? "Knocked out" : ""
        return b.swapProblem(p, i)
    }
    let cur = 0
    while (cur < 2 && problem(cur) != "") cur++
    const paint = function (img: Image) {
        for (let i = 0; i < 3; i++) {
            const f = side.team[i]
            const cx = 27 + i * 53
            const ok = problem(i) == ""
            if (i == cur) UI.pointer(img, cx, 80, UI.blink() ? UI.YELLOW : UI.ORANGE)
            const icon = Art.icon(f.species.id)
            img.drawTransparentImage(ok ? icon : UI.dimmed(icon), cx - 8, 85)
            UI.hpBar(img, cx - 15, 102, 30, f.hp, f.species.hp)
        }
        const f = side.team[cur]
        const why = problem(cur)
        if (why != "") UI.text(img, f.species.shortName + ": " + why, 5, 109, UI.RED)
        else UI.text(img, (forced ? Battle.label(p) + " sends " : "Switch to ") + f.species.shortName, 5, 109, UI.CYAN)
    }
    while (true) {
        View.panel = paint
        Input.settle()
        const k = Input.next()
        if (k == Input.LEFT || k == Input.L) { cur = (cur + 2) % 3; Sfx.move() }
        else if (k == Input.RIGHT || k == Input.R) { cur = (cur + 1) % 3; Sfx.move() }
        else if (k == Input.B && !forced) { Sfx.back(); return null }
        else if (k == Input.A) {
            if (problem(cur) != "") { Sfx.error(); continue }
            if (!forced) return new BattleAction(ActionKind.Swap, cur)
            if (confirm()) {
                Sfx.confirm()
                return new BattleAction(ActionKind.Swap, cur)
            }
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
    if (rematch && !together && !vsCpu) passScreen(1)
    View.sync(b)
    View.viewer = together || vsCpu ? 0 : 1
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
        else if (vsCpu) {
            acts[0] = chooseAction(b, 0)
            acts[1] = Cpu.choose(b, 1, cpuLevel, cpuRng)
        } else {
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
            let slot = 0
            if (vsCpu && p == 1) {
                pause(400)
                slot = Cpu.replacement(b, p, cpuLevel, cpuRng)
            } else {
                if (together) Input.who = p
                slot = teamMenu(b, p, true).index
                Input.who = -1
            }
            b.replaceKnockedOut(p, slot)
            View.slot[p] = slot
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
        UI.bigCenter(img, vsCpu ? (w == 0 ? "YOU" : "CPU") : "PLAYER " + (w + 1), 8, w == 0 ? UI.CYAN : UI.ORANGE, UI.DARK)
        UI.bigCenter(img, vsCpu && w == 0 ? "WIN!" : "WINS!", 26, UI.YELLOW, UI.DARK)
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
                if (vsCpu) {
                    teams[0] = pickTeam(0)
                    teams[1] = Cpu.team(Data.roster(), cpuLevel, cpuRng)
                    reveal(teams)
                    result = runBattle(teams, false)
                    continue
                }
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
