// Balance check: plays many battles between random legal teams with a simple
// computer player on both sides, then reports win rates.
// Run: node simulate.js [battles]
const E = require("./load.js")()
const { Rules, Data, Battle, ActionKind, Rng } = E

const N = parseInt(process.argv[2] || "20000", 10)
const roster = Data.roster()
const pick = new Rng(12345)

function randomTeam() {
    const t = []
    while (t.length < 3) {
        const options = roster.filter(s => Rules.canAdd(t, s, roster))
        t.push(options[pick.int(options.length)])
    }
    return t
}

// Expected damage of a move against the opponent's active cryptid.
function value(b, p, a) {
    const f = b.active(p), t = b.active(1 - p)
    if (a.kind == ActionKind.Bandage) return f.hp < f.species.hp * 0.4 ? 30 : 0
    if (a.kind == ActionKind.Swap) {
        const s = b.sides[p].team[a.index].species
        return Rules.multiplier(s.ctype, t.species.ctype) > 1 && Rules.multiplier(f.species.ctype, t.species.ctype) < 1 ? 20 : 0
    }
    const m = f.species.moves[a.index]
    if (m.isDefend()) return 10
    let v = m.power * m.accuracy / 100 * Rules.multiplier(f.species.ctype, t.species.ctype)
    if (m.effect == E.Effect.Rattle) v += 6
    if (m.effect == E.Effect.Drain) v += 4
    if (m.effect == E.Effect.Tired) v -= 8
    if (m.effect == E.Effect.Recoil) v -= 4
    if (m.effect == E.Effect.First && t.hp <= m.power) v += 20
    return v
}

function choose(b, p) {
    const legal = b.legalActions(p)
    if (pick.int(100) < 20) return legal[pick.int(legal.length)]
    let best = legal[0], bestV = -1e9
    for (const a of legal) {
        const v = value(b, p, a) + pick.int(6)
        if (v > bestV) { bestV = v; best = a }
    }
    return best
}

const wins = {}, games = {}, teamWins = {}, teamGames = {}
const roundsList = []
for (let i = 0; i < N; i++) {
    const teams = [randomTeam(), randomTeam()]
    const b = new Battle(teams[0], teams[1], i + 1)
    while (b.winner < 0) {
        b.resolveRound(choose(b, 0), choose(b, 1))
        for (const p of [b.firstPicker, 1 - b.firstPicker]) {
            if (b.needsReplacement(p)) {
                const slots = [0, 1, 2].filter(s => !b.sides[p].team[s].isOut())
                b.replaceKnockedOut(p, slots[pick.int(slots.length)])
            }
        }
    }
    roundsList.push(b.round - 1)
    for (let p = 0; p < 2; p++) {
        const key = teams[p].map(s => s.id).sort().join("+")
        teamGames[key] = (teamGames[key] || 0) + 1
        if (b.winner == p) teamWins[key] = (teamWins[key] || 0) + 1
        for (const s of teams[p]) {
            games[s.id] = (games[s.id] || 0) + 1
            if (b.winner == p) wins[s.id] = (wins[s.id] || 0) + 1
        }
    }
}
roundsList.sort((a, b) => a - b)
const pct = x => (100 * x).toFixed(1) + "%"
console.log(N + " battles. Rounds: median " + roundsList[N >> 1] + ", middle half " +
    roundsList[N >> 2] + "-" + roundsList[(3 * N) >> 2])
console.log("Win rate by cryptid:")
for (const s of roster) console.log("  " + s.name.padEnd(21) + pct((wins[s.id] || 0) / games[s.id]))
const rates = Object.keys(teamGames).filter(k => teamGames[k] >= 100).map(k => (teamWins[k] || 0) / teamGames[k])
console.log("Teams seen: " + Object.keys(teamGames).length + ", win rate range " +
    pct(Math.min(...rates)) + " to " + pct(Math.max(...rates)))
