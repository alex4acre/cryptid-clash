// Cryptid Clash: input, drawing helpers, menus' building blocks and the
// battle view. Everything is drawn by hand each frame from a single
// renderable, so the screen only ever shows what the current step allows.

// ---------------------------------------------------------------- input
// MakeCode has no X, Y, L and R buttons, so there these say no. Arcade Box
// fills them in for controllers that have them.
namespace ArcadeBox {
    export function has(player: number, button: string): boolean { return false }
    export function held(player: number, button: string): boolean { return false }
}

namespace Input {
    export const UP = 1
    export const DOWN = 2
    export const LEFT = 4
    export const RIGHT = 8
    export const A = 16
    export const B = 32
    export const X = 64
    export const Y = 128
    export const L = 256
    export const R = 512
    const EXTRA_NAMES = ["x", "y", "l", "r"]
    const EXTRA_BITS = [X, Y, L, R]

    let prev = 0
    // Whose controller counts: 0 or 1, or -1 for either one
    export let who = -1

    // What player p is holding down
    export function of(p: number): number {
        const c = p ? controller.player2 : controller.player1
        let s = 0
        if (c.up.isPressed()) s |= UP
        if (c.down.isPressed()) s |= DOWN
        if (c.left.isPressed()) s |= LEFT
        if (c.right.isPressed()) s |= RIGHT
        if (c.A.isPressed()) s |= A
        if (c.B.isPressed()) s |= B
        for (let i = 0; i < 4; i++) if (ArcadeBox.held(p, EXTRA_NAMES[i])) s |= EXTRA_BITS[i]
        return s
    }

    export function state(): number {
        return who < 0 ? of(0) | of(1) : of(who)
    }

    // Waits until A and B are let go, so one press can never close one
    // screen and also act on the next.
    export function settle() {
        pauseUntil(() => (state() & (A | B)) == 0)
        prev = state()
    }

    // Waits for a new press and returns which button it was.
    export function next(): number {
        while (true) {
            pause(15)
            const s = state()
            const pressed = s & ~prev
            prev = s
            if (pressed & A) return A
            if (pressed & B) return B
            for (const k of EXTRA_BITS) if (pressed & k) return k
            if (pressed & UP) return UP
            if (pressed & DOWN) return DOWN
            if (pressed & LEFT) return LEFT
            if (pressed & RIGHT) return RIGHT
        }
    }

    // Waits for A (other buttons are ignored).
    export function waitA() {
        settle()
        while (next() != A) { }
    }
}

// Which controller button does what in battle. Each button is one choice:
//   A, B, L, R   the four moves
//   X            switch cryptid
//   Y            bandage
// A controller without X, Y, L and R uses the d-pad for them instead:
// left and right for the last two moves, up to switch, down for a bandage.
namespace Keys {
    // p is 0 or 1, or -1 for either controller
    function extra(p: number, name: string): boolean {
        if (p < 0) return ArcadeBox.has(0, name) || ArcadeBox.has(1, name)
        return ArcadeBox.has(p, name)
    }
    export function move(p: number, i: number): number {
        if (i == 0) return Input.A
        if (i == 1) return Input.B
        if (i == 2) return extra(p, "l") ? Input.L : Input.LEFT
        return extra(p, "r") ? Input.R : Input.RIGHT
    }
    export function swap(p: number): number { return extra(p, "x") ? Input.X : Input.UP }
    export function bandage(p: number): number { return extra(p, "y") ? Input.Y : Input.DOWN }

    export function label(k: number): string {
        if (k == Input.A) return "A"
        if (k == Input.B) return "B"
        if (k == Input.X) return "X"
        if (k == Input.Y) return "Y"
        if (k == Input.L) return "L"
        if (k == Input.R) return "R"
        if (k == Input.LEFT) return "<"
        if (k == Input.RIGHT) return ">"
        if (k == Input.UP) return "^"
        return "v"
    }

    // A little button with the letter on it, 6 wide and 9 high
    export function badge(img: Image, x: number, y: number, k: number, ok: boolean) {
        img.fillRect(x, y, 6, 9, ok ? UI.YELLOW : UI.DARK)
        img.print(label(k), x + 1, y + 1, UI.BLACK, image.font8)
    }

    // A badge and what it does
    export function row(img: Image, x: number, y: number, k: number, text: string, ok: boolean) {
        badge(img, x, y, k, ok)
        img.print(text, x + 7, y + 1, ok ? UI.WHITE : UI.DARK, image.font8)
    }
}

// ---------------------------------------------------------------- drawing
namespace UI {
    export const W = 160
    export const H = 120
    export const CHARS = 26              // characters per line in font8
    export const BIG = image.scaledFont(image.font8, 2)

    // colors (default Arcade palette)
    export const WHITE = 1
    export const RED = 2
    export const PINK = 3
    export const ORANGE = 4
    export const YELLOW = 5
    export const TEAL = 6
    export const GREEN = 7
    export const BLUE = 8
    export const CYAN = 9
    export const PURPLE = 10
    export const MAUVE = 11
    export const DARK = 12
    export const TAN = 13
    export const BROWN = 14
    export const BLACK = 15

    let painter: (img: Image) => void = null
    export let frame = 0

    scene.setBackgroundColor(BLACK)
    scene.createRenderable(50, function (target: Image, camera: scene.Camera) {
        frame++
        if (painter) painter(target)
    })

    // Sets what the screen shows until the next call.
    export function show(p: (img: Image) => void) {
        painter = p
    }

    export function text(img: Image, s: string, x: number, y: number, c: number) {
        img.print(s, x, y, c, image.font8)
    }

    export function center(img: Image, s: string, y: number, c: number) {
        img.print(s, (W - s.length * 6) >> 1, y, c, image.font8)
    }

    export function bigCenter(img: Image, s: string, y: number, c: number, shadow: number) {
        const x = (W - s.length * 12) >> 1
        img.print(s, x + 1, y + 1, shadow, BIG)
        img.print(s, x, y, c, BIG)
    }

    export function box(img: Image, x: number, y: number, w: number, h: number, fill: number, border: number) {
        img.fillRect(x, y, w, h, fill)
        img.drawRect(x, y, w, h, border)
    }

    // Splits text into lines of at most `width` characters at spaces.
    export function wrap(s: string, width: number): string[] {
        const lines: string[] = []
        const words = s.split(" ")
        let line = ""
        for (const w of words) {
            if (line == "") line = w
            else if (line.length + 1 + w.length <= width) line += " " + w
            else {
                lines.push(line)
                line = w
            }
        }
        if (line != "") lines.push(line)
        return lines
    }

    export function blink(): boolean {
        return (frame >> 4) % 2 == 0
    }

    export function typeColor(t: CType): number {
        switch (t) {
            case CType.Sky: return CYAN
            case CType.Woods: return GREEN
            case CType.Swamp: return TEAL
            case CType.Water: return BLUE
            default: return ORANGE
        }
    }

    export function hpBar(img: Image, x: number, y: number, w: number, hp: number, max: number) {
        img.fillRect(x, y, w, 4, DARK)
        const fill = Math.max(0, Math.min(w - 2, Math.idiv((w - 2) * hp + max - 1, max)))
        let c = GREEN
        if (hp * 2 <= max) c = YELLOW
        if (hp * 5 <= max) c = RED
        if (fill > 0) img.fillRect(x + 1, y + 1, fill, 2, c)
    }

    // An on-screen button. The chosen one is filled in; one that can't be
    // used is greyed out.
    export function button(img: Image, x: number, y: number, w: number, h: number, label: string, chosen: boolean, ok: boolean) {
        if (chosen) img.fillRect(x, y, w, h, ok ? YELLOW : DARK)
        else img.fillRect(x, y, w, h, BLACK)
        img.drawRect(x, y, w, h, chosen ? YELLOW : ok ? MAUVE : DARK)
        const c = chosen ? BLACK : ok ? WHITE : DARK
        img.print(label, x + ((w - label.length * 6 + 1) >> 1), y + ((h - 7) >> 1), c, image.font8)
    }

    // A small arrow pointing down at whatever is under (cx, y + 4).
    export function pointer(img: Image, cx: number, y: number, c: number) {
        for (let i = 0; i < 4; i++) img.fillRect(cx - 3 + i, y + i, 7 - i * 2, 1, c)
    }

    export function bandageIcon(img: Image, x: number, y: number) {
        img.fillRect(x, y + 1, 5, 3, WHITE)
        img.fillRect(x + 1, y, 3, 5, WHITE)
        img.fillRect(x + 2, y + 1, 1, 3, RED)
        img.fillRect(x + 1, y + 2, 3, 1, RED)
    }

    // A grey silhouette, used for cryptids that can't be picked.
    const dimCache: Image[] = []
    const dimSource: Image[] = []
    export function dimmed(src: Image): Image {
        const i = dimSource.indexOf(src)
        if (i >= 0) return dimCache[i]
        const d = src.clone()
        for (let c = 1; c < 16; c++) if (c != BLACK) d.replace(c, DARK)
        dimSource.push(src)
        dimCache.push(d)
        return d
    }

    const flipSource: Image[] = []
    const flipCache: Image[] = []
    export function flipped(src: Image): Image {
        const i = flipSource.indexOf(src)
        if (i >= 0) return flipCache[i]
        const d = src.clone()
        d.flipX()
        flipSource.push(src)
        flipCache.push(d)
        return d
    }
}

// ---------------------------------------------------------------- battle view
// What the battle screen shows. It trails the engine's state while a round
// is played back, one event at a time.
namespace View {
    export let battle: Battle = null
    export let viewer = 0                  // whose side is at the bottom
    export const slot = [0, 0]
    export const hp = [[0, 0, 0], [0, 0, 0]]
    export const bandages = [0, 0]
    export const dx = [0, 0]               // sprite offsets for animations
    export const dy = [0, 0]
    export const hidden = [false, false]
    export const flash = [false, false]

    // The bottom panel: either message lines or a custom painter.
    export let lines: string[] = []
    export let more = false                // show the "A" prompt
    export let panel: (img: Image) => void = null

    export function sync(b: Battle) {
        battle = b
        for (let p = 0; p < 2; p++) {
            const side = b.sides[p]
            slot[p] = side.active
            for (let i = 0; i < side.team.length; i++) hp[p][i] = side.team[i].hp
            bandages[p] = side.bandages
            dx[p] = 0
            dy[p] = 0
            hidden[p] = side.fighter().isOut()
            flash[p] = false
        }
        lines = []
        more = false
        panel = null
    }

    export function species(p: number): Species {
        return battle.sides[p].team[slot[p]].species
    }

    function alive(p: number, i: number): boolean { return hp[p][i] > 0 }

    function info(img: Image, p: number, x: number, y: number, w: number, h: number, showNumber: boolean) {
        const s = species(p)
        UI.box(img, x, y, w, h, UI.WHITE, UI.BLACK)
        img.drawLine(x + 1, y + h, x + w, y + h, UI.DARK)
        UI.text(img, s.shortName, x + 3, y + 3, UI.BLACK)
        img.drawTransparentImage(Art.typeIcon(s.ctype), x + w - 11, y + 3)
        UI.hpBar(img, x + 3, y + 12, 52, hp[p][slot[p]], s.hp)
        // team: one dot per cryptid, filled while it can still fight
        for (let i = 0; i < 3; i++) {
            const cx = x + 60 + i * 6
            if (alive(p, i)) img.fillRect(cx, y + 12, 4, 4, UI.RED)
            else img.drawRect(cx, y + 12, 4, 4, UI.DARK)
        }
        let by = y + 17
        if (showNumber) {
            UI.text(img, hp[p][slot[p]] + "/" + s.hp, x + 3, y + 19, UI.BLACK)
            img.print(Battle.label(p), x + 50, y + 21, UI.MAUVE, image.font5)
            by = y + 20
        } else {
            img.print(Battle.label(p), x + 3, y + 17, UI.MAUVE, image.font5)
        }
        for (let i = 0; i < bandages[p]; i++) UI.bandageIcon(img, x + w - 9 - i * 7, by)
    }

    export function paint(img: Image) {
        const own = viewer
        const opp = 1 - viewer
        // night sky and ground
        img.fillRect(0, 0, 160, 78, UI.BLACK)
        for (let i = 0; i < 18; i++) img.setPixel((i * 37 + 11) % 160, (i * 23 + 5) % 70, i % 3 == 0 ? UI.MAUVE : UI.DARK)
        img.fillRect(0, 66, 160, 12, UI.DARK)
        // platforms
        fillEllipse(img, 134, 36, 22, 5, UI.TEAL)
        fillEllipse(img, 28, 74, 24, 5, UI.TEAL)

        if (!hidden[opp] && !(flash[opp] && UI.blink())) {
            img.drawTransparentImage(UI.flipped(Art.sprite(species(opp).id)), 118 + dx[opp], 4 + dy[opp])
        }
        if (!hidden[own] && !(flash[own] && UI.blink())) {
            img.drawTransparentImage(Art.sprite(species(own).id), 12 + dx[own], 42 + dy[own])
        }
        info(img, opp, 2, 2, 86, 24, false)
        info(img, own, 72, 46, 86, 30, true)

        // bottom panel
        UI.box(img, 0, 78, 160, 42, UI.BLACK, UI.WHITE)
        if (panel) panel(img)
        else {
            for (let i = 0; i < lines.length && i < 4; i++) UI.text(img, lines[i], 5, 82 + i * 9, UI.WHITE)
            if (more && UI.blink()) UI.text(img, "A", 150, 109, UI.YELLOW)
        }
    }

    function fillEllipse(img: Image, cx: number, cy: number, rx: number, ry: number, c: number) {
        for (let y = -ry; y <= ry; y++) {
            const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)))
            img.fillRect(cx - w, cy + y, w * 2 + 1, 1, c)
        }
    }

    // Shows a message in the bottom panel and waits for A.
    export function say(s: string) {
        panel = null
        lines = UI.wrap(s, 25)
        more = true
        Input.waitA()
        more = false
    }

    // Shows a message without waiting.
    export function note(s: string) {
        panel = null
        lines = UI.wrap(s, 25)
        more = false
    }
}
