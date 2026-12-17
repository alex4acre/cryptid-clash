// Background music (a tiny step sequencer, from Cryptid Hunters) and sound effects.
//
// A song is a few voices that play together. Each voice is a row of steps
// separated by spaces:
//   "A4"  start a note (letter, optional # or b, octave)
//   "-"   hold the previous note one more step
//   "."   rest
// All voices of a song must have the same number of steps.

class Voice {
    wave: WaveShape
    volume: number          // 0-255
    slide: number           // end pitch as a fraction of the start (1 = steady)
    freqs: number[]         // 0 = no new note on this step
    lengths: number[]       // in steps

    constructor(wave: WaveShape, volume: number, slide: number, notes: string) {
        this.wave = wave
        this.volume = volume
        this.slide = slide
        this.freqs = []
        this.lengths = []
        let last = -1
        for (const tok of notes.split(" ")) {
            if (tok == "") continue
            if (tok == "-") {
                this.freqs.push(0)
                this.lengths.push(0)
                if (last >= 0) this.lengths[last]++
            } else if (tok == ".") {
                this.freqs.push(0)
                this.lengths.push(0)
                last = -1
            } else {
                last = this.freqs.length
                this.freqs.push(Tunes.noteFreq(tok))
                this.lengths.push(1)
            }
        }
    }
}

class Song {
    stepMs: number
    loop: boolean
    voices: Voice[]
    steps: number

    constructor(stepMs: number, loop: boolean, voices: Voice[]) {
        this.stepMs = stepMs
        this.loop = loop
        this.voices = voices
        this.steps = 0
        for (const v of voices) this.steps = Math.max(this.steps, v.freqs.length)
    }
}

namespace Tunes {
    const SEMITONES = [9, 11, 0, 2, 4, 5, 7]   // A B C D E F G

    export function noteFreq(note: string): number {
        let semi = SEMITONES[note.charCodeAt(0) - 65]
        let i = 1
        if (note.charAt(1) == "#") { semi++; i++ }
        else if (note.charAt(1) == "b") { semi--; i++ }
        const octave = parseInt(note.substr(i))
        const midi = (octave + 1) * 12 + semi
        return 440 * Math.pow(2, (midi - 69) / 12)
    }

    let current: Song = null
    let pos = 0

    // Starts a song from the beginning, unless it is already playing.
    export function play(s: Song) {
        if (current == s) return
        current = s
        pos = 0
    }

    export function stop() {
        current = null
    }

    function playStep(s: Song, step: number) {
        for (const v of s.voices) {
            const f = v.freqs[step]
            if (!f) continue
            const ms = Math.max(30, v.lengths[step] * s.stepMs - 15)
            music.play(music.createSoundEffect(v.wave, f, Math.max(20, f * v.slide), v.volume, 0, ms,
                SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
        }
    }

    control.runInParallel(function () {
        while (true) {
            const s = current
            if (!s) {
                pause(40)
                continue
            }
            if (pos >= s.steps) {
                pos = 0
                if (!s.loop) {
                    if (current == s) current = null
                    continue
                }
            }
            playStep(s, pos)
            pos++
            pause(s.stepMs)
        }
    })
    // Title screen: spooky but friendly (D minor).
    export const TITLE = new Song(220, true, [
        new Voice(WaveShape.Triangle, 65, 1,
            "D5 - A4 - F4 - A4 -   D5 - E5 - F5 - - -   E5 - C5 - A4 - C5 -   E5 - - - . . . . " +
            "D5 - A4 - F4 - A4 -   Bb4 - A4 - G4 - F4 -   E4 - G4 - A4 - C#5 -   D5 - - - . . . . "),
        new Voice(WaveShape.Sine, 110, 1,
            "D3 - - - A2 - - -   D3 - - - A2 - - -   C3 - - - G2 - - -   C3 - - - G2 - - - " +
            "D3 - - - A2 - - -   Bb2 - - - F2 - - -   A2 - - - E2 - - -   D3 - - - A2 - - - ")
    ])

    // Battle: driving and upbeat (E minor).
    export const BATTLE = new Song(125, true, [
        new Voice(WaveShape.Square, 35, 1,
            "E5 . E5 G5 . E5 B4 .   C5 . C5 E5 . D5 B4 .   A4 . A4 C5 . B4 A4 .   B4 - - - D#5 - - - " +
            "E5 . E5 G5 . A5 G5 .   F#5 . E5 D5 . E5 F#5 .   G5 . F#5 E5 . D5 C5 .   B4 - - - . . . . "),
        new Voice(WaveShape.Triangle, 90, 1,
            "E3 E3 B3 E3 E3 E3 B3 E3   C3 C3 G3 C3 C3 C3 G3 C3   A2 A2 E3 A2 A2 A2 E3 A2   B2 B2 F#3 B2 B2 B2 D#3 B2 " +
            "E3 E3 B3 E3 E3 E3 B3 E3   D3 D3 A3 D3 D3 D3 A3 D3   C3 C3 G3 C3 A2 A2 E3 A2   B2 B2 F#3 B2 B2 . . . "),
        new Voice(WaveShape.Noise, 40, 0.5,
            "C6 . . . C4 . . .   C6 . . . C4 . . .   C6 . . . C4 . . .   C6 . . . C4 . C4 . " +
            "C6 . . . C4 . . .   C6 . . . C4 . . .   C6 . . . C4 . . .   C6 . C4 . C4 . C4 . ")
    ])

    // A win! Plays once (C major).
    export const FANFARE = new Song(110, false, [
        new Voice(WaveShape.Square, 50, 1,
            "G4 . C5 . E5 . G5 - - - E5 - G5 - - -   A5 - - - G5 - - - C6 - - - - - - - . ."),
        new Voice(WaveShape.Triangle, 70, 1,
            "E4 . G4 . C5 . E5 - - - C5 - E5 - - -   F5 - - - D5 - - - E5 - - - - - - - . ."),
        new Voice(WaveShape.Sine, 120, 1,
            "C3 - - - - - - - C3 - - - - - - -   F3 - - - G3 - - - C3 - - - - - - - . .")
    ])
}

// Short sound effects. Every menu choice makes the same confirm sound, so
// nothing about a secret choice can be heard.
namespace Sfx {
    function fx(wave: WaveShape, f0: number, f1: number, vol: number, ms: number) {
        music.play(music.createSoundEffect(wave, f0, f1, vol, 0, ms,
            SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
    }
    export function move() { fx(WaveShape.Square, 700, 700, 40, 25) }
    export function confirm() { fx(WaveShape.Square, 600, 1200, 80, 90) }
    export function back() { fx(WaveShape.Square, 500, 300, 60, 70) }
    export function error() { fx(WaveShape.Sawtooth, 140, 110, 90, 160) }
    export function hit() { fx(WaveShape.Noise, 900, 200, 160, 160) }
    export function bigHit() { fx(WaveShape.Noise, 1400, 100, 220, 260) }
    export function miss() { fx(WaveShape.Sine, 900, 1500, 70, 120) }
    export function heal() { fx(WaveShape.Sine, 500, 1000, 90, 250) }
    export function defend() { fx(WaveShape.Triangle, 300, 600, 100, 180) }
    export function knockout() { fx(WaveShape.Triangle, 600, 80, 140, 600) }
    export function swap() { fx(WaveShape.Square, 300, 900, 60, 150) }
}
