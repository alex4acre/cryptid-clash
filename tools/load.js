// Loads the MakeCode engine files (rules.ts, data.ts, engine.ts, cpu.ts) into Node.
// They share one global scope in MakeCode, so they are joined, transpiled
// and run together here.
const fs = require("fs")
const path = require("path")
const vm = require("vm")
const ts = require("typescript")

const FILES = ["rules.ts", "data.ts", "engine.ts", "cpu.ts"]

module.exports = function load() {
    const root = path.join(__dirname, "..")
    let src = FILES.map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n")
    src += "\n;globalThis.__exports = { Rules, Data, Move, Species, Rng, Fighter, BattleAction, BattleEvent, Side, Battle, Cpu," +
        " CType, Effect, ActionKind, Rarity, EvKind }\n"
    const out = ts.transpileModule(src, {
        compilerOptions: { target: ts.ScriptTarget.ES2019, preserveConstEnums: true }
    })
    const ctx = { Math, console }
    ctx.globalThis = ctx
    vm.createContext(ctx)
    vm.runInContext(out.outputText, ctx, { filename: "engine-bundle.js" })
    return ctx.__exports
}
