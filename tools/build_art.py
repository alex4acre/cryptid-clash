#!/usr/bin/env python3
"""Builds art.ts for Cryptid Clash.

  python3 tools/build_art.py PATH/TO/cryptid-hunters/art.ts [--preview out.png]

Copies the 32x32 sprites and 16x16 icons for Bigfoot, Thunderbird, Skunk Ape
and Lizard Man from Cryptid Hunters, draws the other cryptids (Nessie, Kraken,
Ogopogo, Mokele-Mbembe, Ropen, Yowie, Bunyip, Nandi Bear, Yeti, Kongamato,
Velociraptor, Emela-ntouka, Mbielu-mbielu-mbielu, Burrunjor, Champ, Tombstone
Thunderbird) from simple
shapes, and adds
the type icons. Colors are the default MakeCode Arcade palette (0-9, a-f).
"""
import math
import re
import sys

PALETTE = {
    '.': None, '1': (255, 255, 255), '2': (255, 33, 33), '3': (255, 147, 196), '4': (255, 129, 53),
    '5': (255, 246, 9), '6': (36, 156, 163), '7': (120, 220, 82), '8': (0, 63, 173), '9': (135, 242, 255),
    'a': (142, 46, 196), 'b': (164, 131, 159), 'c': (92, 64, 108), 'd': (229, 205, 196), 'e': (145, 70, 61),
    'f': (0, 0, 0),
}

COPIED = [("BIGFOOT", "bigfoot"), ("THUNDERBIRD", "thunderbird"),
          ("SKUNK_APE", "skunkape"), ("LIZARD_MAN", "lizardman")]


class Canvas:
    def __init__(self, w=32, h=32):
        self.w, self.h = w, h
        self.px = [['.'] * w for _ in range(h)]

    def set(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[y][x]
        return '.'

    def ellipse(self, cx, cy, rx, ry, c):
        for y in range(self.h):
            for x in range(self.w):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    self.px[y][x] = c

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.set(x, y, c)

    def poly(self, pts, c):
        for y in range(self.h):
            for x in range(self.w):
                if inside(x + 0.5, y + 0.5, pts):
                    self.px[y][x] = c

    def line(self, pts, width, c):
        """A thick polyline through pts (list of (x, y))."""
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            steps = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
            for i in range(steps + 1):
                t = i / steps
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                r = width / 2.0
                for yy in range(int(y - r) - 1, int(y + r) + 2):
                    for xx in range(int(x - r) - 1, int(x + r) + 2):
                        if (xx + 0.5 - x - 0.5) ** 2 + (yy + 0.5 - y - 0.5) ** 2 <= r * r:
                            self.set(xx, yy, c)

    def outline(self, c='f', skip='.'):
        """Draws a 1-pixel outline around everything that isn't transparent."""
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x] != '.':
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    n = self.get(x + dx, y + dy)
                    if n != '.' and n != c and n not in skip:
                        add.append((x, y))
                        break
        for x, y in add:
            self.px[y][x] = c

    def mirror(self):
        self.px = [r[::-1] for r in self.px]
        return self

    def rows(self):
        return [''.join(r) for r in self.px]


def inside(x, y, pts):
    n, res = len(pts), False
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            res = not res
        j = i
    return res


def water(cv, top, c1='8', c2='9'):
    for y in range(top, 32):
        for x in range(32):
            if cv.px[y][x] == '.':
                cv.px[y][x] = c1
    for x in range(32):
        if (x // 3) % 2 == 0:
            cv.set(x, top, c2)
        if ((x + 5) // 4) % 3 == 0:
            cv.set(x, top + 4, c2)


# ------------------------------------------------------------------ new cryptids
# All face right.


def nessie():
    cv = Canvas()
    # neck rising out of the water, head looking right
    cv.line([(9, 27), (9, 18), (11, 11), (15, 7), (20, 6)], 4, '7')
    cv.ellipse(22, 7, 4.5, 3, '7')
    cv.ellipse(26, 8, 2.5, 1.6, '7')           # snout
    # humps
    cv.ellipse(17, 26, 4, 4, '7')
    cv.ellipse(26, 27, 3.5, 3, '7')
    cv.ellipse(4, 27, 2.5, 2.2, '7')           # tail tip
    cv.outline()
    # belly shading and eye
    cv.line([(10, 26), (10, 19), (12, 13)], 1, '6')
    cv.set(22, 6, 'f')
    cv.set(23, 6, '1')
    cv.set(28, 8, 'f')
    water(cv, 26)
    return cv


def kraken():
    cv = Canvas()
    # tentacles, curling
    arms = [
        [(10, 16), (6, 20), (3, 25), (4, 29), (7, 29)],
        [(13, 18), (11, 23), (10, 28), (12, 31)],
        [(19, 18), (21, 23), (22, 28), (20, 31)],
        [(22, 16), (26, 20), (29, 25), (28, 29), (25, 29)],
        [(9, 13), (4, 12), (1, 15), (2, 18)],
        [(23, 13), (28, 12), (31, 15), (30, 18)],
    ]
    for a in arms:
        cv.line(a, 3, 'a')
    cv.ellipse(16, 10, 8, 9, 'a')              # head
    cv.ellipse(16, 17, 7, 3, 'a')
    cv.outline()
    for a in arms:                             # suckers
        for (x, y) in a[1:-1]:
            cv.set(x, y + 1, 'b')
    cv.ellipse(13, 5, 2, 2.5, 'b')             # shine
    cv.ellipse(12.5, 12, 2.2, 2, '5')          # eyes
    cv.ellipse(19.5, 12, 2.2, 2, '5')
    cv.rect(12, 12, 13, 12, 'f')
    cv.rect(19, 12, 20, 12, 'f')
    return cv


def mokele():
    cv = Canvas()
    cv.ellipse(13, 19, 10, 6, '6')                                   # body
    cv.line([(4, 18), (1, 21), (0, 24)], 3, '6')                     # tail
    cv.line([(20, 16), (23, 11), (25, 6), (26, 4)], 4, '6')          # neck
    cv.ellipse(27, 4, 3.5, 2.2, '6')                                 # head
    for x in (6, 10, 16, 20):                                        # legs
        cv.rect(x, 23, x + 2, 29, '6')
    cv.outline()
    cv.ellipse(12, 22, 7, 2, '7')                                    # belly
    for x, y in ((9, 15), (13, 14), (17, 15), (11, 18), (15, 18)):  # back spots
        cv.set(x, y, '7')
        cv.set(x + 1, y, '7')
    for x in (6, 10, 16, 20):
        cv.rect(x, 29, x + 2, 29, 'c')                               # toes
    cv.set(28, 3, 'f')
    cv.set(30, 5, 'f')
    return cv


def ropen():
    cv = Canvas()
    # wings
    cv.poly([(14, 13), (2, 4), (0, 6), (5, 15), (10, 20), (15, 18)], 'c')
    cv.poly([(16, 13), (27, 20), (21, 21), (15, 19)], 'c')
    cv.poly([(13, 14), (4, 7), (6, 14), (11, 18)], 'b')
    # body, tail with a diamond tip
    cv.ellipse(15, 16, 5, 3.2, 'c')
    cv.line([(10, 17), (6, 22), (3, 26)], 1.5, 'c')
    cv.poly([(3, 24), (5, 26), (3, 29), (1, 26)], '5')
    # head, crest and long beak to the right
    cv.ellipse(21, 12, 3.2, 2.8, 'c')
    cv.poly([(19, 10), (14, 6), (17, 11)], 'c')
    cv.poly([(23, 11), (31, 13), (23, 14)], 'd')
    # legs
    cv.line([(14, 19), (13, 24)], 1, 'c')
    cv.line([(17, 19), (18, 24)], 1, 'c')
    cv.outline(skip='5')
    cv.set(21, 11, '5')                                              # glowing eye
    cv.set(22, 11, '5')
    # the glow
    for x, y in ((2, 23), (4, 23), (0, 26), (5, 28), (1, 29)):
        if cv.get(x, y) == '.':
            cv.set(x, y, '5')
    return cv




def yowie():
    cv = Canvas()
    cv.ellipse(16, 17, 9, 9, 'd')                            # big shaggy body
    cv.line([(12, 24), (11, 31)], 4, 'd')
    cv.line([(20, 24), (21, 31)], 4, 'd')
    cv.line([(8, 12), (4, 20), (3, 26)], 3.5, 'd')           # long arms
    cv.line([(24, 12), (28, 20), (29, 26)], 3.5, 'd')
    cv.ellipse(16, 6, 5, 5, 'd')                             # head
    cv.outline('e')
    cv.ellipse(16, 7, 3, 2.5, 'e')                           # face
    cv.set(15, 6, 'f')
    cv.set(17, 6, 'f')
    cv.rect(15, 8, 17, 8, 'f')
    for x, y in ((11, 14), (20, 15), (14, 20), (19, 21), (12, 25), (21, 26)):
        cv.set(x, y, 'e')                                    # fur
        cv.set(x, y + 1, 'e')
    cv.outline()
    return cv



def bunyip():
    cv = Canvas()
    cv.ellipse(14, 20, 11, 6, 'e')                           # body
    cv.ellipse(25, 14, 5.5, 5, 'e')                          # dog-like head
    cv.ellipse(29, 16, 2.5, 2.2, 'e')
    cv.poly([(22, 10), (21, 6), (24, 9)], 'e')               # ear
    cv.poly([(1, 22), (5, 18), (6, 24)], 'e')                # tail flipper
    cv.poly([(6, 24), (3, 29), (10, 26)], 'e')               # flippers
    cv.poly([(18, 24), (17, 29), (23, 26)], 'e')
    cv.outline()
    cv.line([(27, 18), (27, 22)], 1, '1')                    # tusks
    cv.line([(30, 18), (30, 21)], 1, '1')
    cv.ellipse(13, 18, 6, 2, 'c')                            # back shading
    cv.set(26, 12, '5')
    cv.set(31, 15, 'f')
    water(cv, 25, '6', '7')                                  # swamp water
    return cv


def ogopogo():
    cv = Canvas()
    # coils of a lake serpent and a horse-like head
    cv.line([(2, 26), (5, 19), (9, 19), (11, 26)], 3.5, '6')
    cv.line([(13, 26), (16, 17), (20, 17), (22, 26)], 3.5, '6')
    cv.line([(24, 26), (25, 14), (24, 8), (22, 5)], 3.5, '6')
    cv.ellipse(19, 5, 4, 3, '6')
    cv.ellipse(15, 6, 2.5, 2, '6')                           # snout (facing left: it turns toward the foe)
    cv.poly([(22, 3), (25, 0), (23, 4)], '6')                # ear frill
    cv.outline()
    for x, y in ((5, 20), (16, 18), (24, 12), (25, 18)):
        cv.set(x, y, '7')
        cv.set(x + 1, y, '7')
    cv.set(18, 4, 'f')
    cv.set(13, 6, 'f')
    water(cv, 25)
    return cv.mirror()


def nandibear():
    cv = Canvas()
    # high shoulders and a sloping back, like a giant hyena-bear
    cv.poly([(4, 18), (10, 9), (20, 7), (25, 11), (24, 21), (6, 22)], 'e')
    cv.ellipse(26, 13, 4.5, 4, 'e')                          # head
    cv.ellipse(30, 15, 2, 2, 'e')                            # snout
    cv.ellipse(25, 9, 1.5, 1.5, 'e')                         # ear
    for x0, x1 in ((6, 6), (10, 10), (18, 18), (22, 22)):    # legs
        cv.rect(x0, 20, x1 + 2, 28, 'e')
    cv.outline()
    cv.poly([(10, 9), (20, 7), (22, 10), (12, 12)], 'c')     # dark shaggy mane
    for x in range(11, 21, 2):
        cv.set(x, 6, 'c')
    for x0 in (6, 10, 18, 22):
        cv.rect(x0, 28, x0 + 2, 28, 'f')
        cv.set(x0 + 2, 28, 'd')                              # claws
    cv.set(27, 12, '5')
    cv.set(31, 15, 'f')
    cv.rect(28, 17, 30, 17, '1')
    return cv



def yeti():
    cv = Canvas()
    cv.ellipse(16, 17, 9, 9, '1')                            # big snowy body
    cv.line([(12, 24), (11, 31)], 4, '1')
    cv.line([(20, 24), (21, 31)], 4, '1')
    cv.line([(8, 12), (4, 19), (3, 25)], 4, '1')
    cv.line([(24, 12), (28, 19), (29, 25)], 4, '1')
    cv.ellipse(16, 6, 5.5, 5, '1')
    cv.outline('b')
    cv.outline()
    cv.ellipse(16, 7, 3.2, 2.6, '9')                         # icy blue face
    cv.set(15, 6, 'f')
    cv.set(17, 6, 'f')
    cv.rect(15, 8, 17, 8, '8')
    for x, y in ((11, 14), (21, 15), (13, 20), (19, 21), (16, 24)):
        cv.set(x, y, 'd')
    for x in (2, 4, 28, 30):
        cv.set(x, 26, '9')                                   # icy claws
    return cv


def kongamato():
    cv = Canvas()
    # a red-brown pterosaur, the "boat breaker", wings spread wide
    cv.poly([(13, 14), (0, 5), (1, 13), (5, 19), (14, 19)], 'e')
    cv.poly([(17, 14), (31, 5), (30, 13), (26, 19), (17, 19)], 'e')
    cv.poly([(13, 15), (3, 8), (5, 16), (13, 18)], '4')
    cv.poly([(17, 15), (28, 8), (26, 16), (17, 18)], '4')
    cv.ellipse(15, 17, 3.5, 4, 'e')                          # body
    cv.line([(14, 21), (13, 26)], 1, 'e')                    # legs
    cv.line([(16, 21), (17, 26)], 1, 'e')
    cv.ellipse(19, 11, 3, 2.6, 'e')                          # head
    cv.poly([(19, 9), (14, 5), (17, 10)], 'e')               # crest
    cv.poly([(21, 10), (30, 12), (21, 13)], 'd')             # long toothy beak
    cv.outline()
    cv.set(19, 10, '2')
    for x in (23, 25, 27):
        cv.set(x, 13, '1')
    return cv


def velociraptor():
    cv = Canvas()
    cv.ellipse(14, 16, 6, 4.5, '4')                          # body
    cv.line([(9, 15), (4, 12), (0, 11)], 2.5, '4')           # tail
    cv.line([(18, 13), (21, 8)], 2.5, '4')                   # neck
    cv.ellipse(24, 7, 4, 2.6, '4')                           # head
    cv.line([(16, 20), (17, 25), (15, 30)], 2.2, '4')        # legs
    cv.line([(11, 20), (11, 25), (9, 30)], 2.2, '4')
    cv.line([(19, 15), (22, 18)], 1, '4')                    # arm
    cv.outline()
    for x in (8, 12, 16):                                    # stripes
        cv.line([(x, 13), (x + 1, 17)], 0.6, 'e')
    cv.ellipse(15, 18, 4, 1.5, 'd')                          # belly
    cv.set(24, 6, '5')
    cv.rect(25, 9, 28, 9, '1')                               # teeth
    cv.set(17, 31 - 1, '1')                                  # sickle claws
    cv.set(11, 30, '1')
    cv.set(23, 18, '1')
    return cv


def emela():
    cv = Canvas()
    # a big rhino-like river beast with one horn
    cv.ellipse(13, 18, 11, 7, 'b')
    cv.ellipse(25, 16, 5.5, 4.5, 'b')                        # head
    cv.poly([(27, 10), (31, 3), (30, 11)], 'd')              # horn
    cv.poly([(22, 11), (20, 6), (24, 10)], 'b')              # frill
    cv.line([(2, 18), (0, 22)], 2.5, 'b')                    # tail
    for x in (5, 10, 16, 20):
        cv.rect(x, 22, x + 2, 27, 'b')
    cv.outline()
    cv.ellipse(12, 15, 7, 2, 'c')                            # back shading
    cv.set(25, 15, '2')
    cv.rect(28, 18, 30, 18, 'f')
    water(cv, 25, '6', '7')
    return cv


def mbielu():
    cv = Canvas()
    # a stegosaur with algae-green plates, standing in the water
    for i, (x, y) in enumerate(((7, 11), (11, 8), (15, 7), (19, 8), (23, 11))):
        cv.poly([(x - 2, y + 5), (x, y - 1), (x + 2, y + 5)], '6')   # plates
    cv.ellipse(15, 17, 10, 6, '7')                                    # body
    cv.ellipse(28, 19, 3, 2.5, '7')                                   # small head
    cv.line([(24, 18), (27, 19)], 2.5, '7')
    cv.line([(5, 17), (0, 14)], 2.5, '7')                             # tail
    for x in (6, 11, 17, 22):
        cv.rect(x, 21, x + 2, 27, '7')
    cv.outline()
    for x, y in ((0, 13), (1, 12)):
        cv.set(x, y, 'd')                                             # tail spikes
    cv.ellipse(15, 20, 7, 1.5, '6')
    cv.set(29, 18, 'f')
    water(cv, 25)
    return cv


def burrunjor():
    cv = Canvas()
    # a huge two-legged "living T. rex" with a big head and tiny arms
    cv.ellipse(13, 16, 8, 6, 'c')                            # body
    cv.line([(6, 16), (0, 22)], 3.5, 'c')                    # tail
    cv.ellipse(23, 8, 6.5, 4.5, 'c')                         # head
    cv.line([(17, 12), (20, 10)], 4, 'c')                    # neck
    cv.line([(11, 21), (10, 27), (8, 30)], 3.5, 'c')         # legs
    cv.line([(16, 21), (17, 27), (19, 30)], 3.5, 'c')
    cv.line([(20, 15), (22, 17)], 1, 'c')                    # tiny arm
    cv.outline()
    cv.ellipse(15, 18, 5, 2.5, 'b')                          # belly
    cv.rect(23, 11, 29, 11, 'f')                             # mouth
    for x in (23, 25, 27, 29):
        cv.set(x, 10, '1')                                   # teeth
    cv.set(24, 6, '5')
    cv.rect(6, 30, 9, 30, 'f')
    cv.rect(18, 30, 21, 30, 'f')
    return cv


def champ():
    cv = Canvas()
    # the lake monster of Lake Champlain: a long neck, humps and a horse-like head
    cv.line([(22, 27), (22, 18), (20, 11), (16, 6), (11, 5)], 3.5, 'e')
    cv.ellipse(9, 6, 4, 2.8, 'e')
    cv.ellipse(5, 7, 2.2, 1.6, 'e')
    cv.poly([(12, 4), (14, 1), (14, 5)], 'e')                # ear frill
    cv.ellipse(12, 26, 4, 3.5, 'e')                          # humps
    cv.ellipse(28, 27, 3, 2.5, 'e')
    cv.outline()
    cv.line([(21, 26), (21, 19), (19, 13)], 1, 'd')
    cv.set(9, 5, 'f')
    cv.set(4, 7, 'f')
    water(cv, 26)
    return cv.mirror()


def tombstone():
    cv = Canvas()
    # the Tombstone Thunderbird: a huge leathery-winged flier over the desert
    cv.poly([(13, 13), (0, 3), (0, 9), (3, 16), (8, 19), (14, 18)], 'd')
    cv.poly([(17, 13), (31, 3), (31, 9), (28, 16), (23, 19), (17, 18)], 'd')
    for x0, x1 in ((3, 10), (6, 12), (25, 21), (28, 19)):
        cv.line([(x0, 6 if x0 < 16 else 6), (x1, 17)], 0.6, 'e')        # wing fingers
    cv.ellipse(15, 17, 4, 4.5, 'b')                          # body
    cv.line([(13, 21), (12, 27)], 1.2, 'b')                  # legs
    cv.line([(17, 21), (18, 27)], 1.2, 'b')
    cv.ellipse(20, 10, 3.2, 2.8, 'b')                        # head
    cv.poly([(18, 8), (12, 3), (17, 10)], 'b')               # long crest
    cv.poly([(22, 9), (31, 11), (22, 12)], 'e')              # beak
    cv.outline()
    cv.set(20, 9, '2')
    cv.rect(11, 27, 13, 27, 'f')
    cv.rect(17, 27, 19, 27, 'f')
    # a cactus below, for the desert
    cv.rect(26, 23, 27, 31, '7')
    cv.rect(24, 25, 24, 28, '7')
    cv.rect(25, 28, 25, 28, '7')
    cv.rect(29, 24, 29, 27, '7')
    cv.rect(28, 27, 28, 27, '7')
    return cv


# ------------------------------------------------------------------ type icons (8x8)
TYPE_ICONS = {
    "SKY": [   # a cloud
        "........",
        "...99...",
        "..9999..",
        ".999999.",
        "99999999",
        "99999999",
        ".999999.",
        "........",
    ],
    "WOODS": [  # a pine tree
        "...77...",
        "..7777..",
        "...77...",
        ".777777.",
        "..7777..",
        "77777777",
        "...ee...",
        "...ee...",
    ],
    "SWAMP": [  # reeds
        ".e....e.",
        ".e..e.e.",
        ".6..e.6.",
        ".6..6.6.",
        ".6.66.6.",
        "66.6.66.",
        "6666666.",
        "........",
    ],
    "WATER": [  # a wave
        "........",
        "...888..",
        "..8..88.",
        ".8....8.",
        "8..88...",
        "8.8888.8",
        ".888888.",
        "........",
    ],
    "PREHISTORIC": [  # a bone
        "44....44",
        "444..444",
        ".444444.",
        "..4444..",
        "..4444..",
        ".444444.",
        "444..444",
        "44....44",
    ],
}


# ------------------------------------------------------------------ helpers

def read_sprites(path):
    src = open(path).read()
    out = {}
    for m in re.finditer(r"export const (\w+) = img`(.*?)`", src, re.S):
        rows = [''.join(line.split()) for line in m.group(2).strip().splitlines()]
        out[m.group(1)] = rows
    return out


def shrink(rows):
    """32x32 -> 16x16: the most common non-transparent color in each 2x2 block,
    favoring the outline and anything that isn't the main body color."""
    out = []
    for y in range(0, len(rows), 2):
        line = ''
        for x in range(0, len(rows[0]), 2):
            block = [rows[y][x], rows[y][x + 1], rows[y + 1][x], rows[y + 1][x + 1]]
            solid = [c for c in block if c != '.']
            if len(solid) < 2:
                line += '.'
                continue
            counts = {}
            for c in solid:
                counts[c] = counts.get(c, 0) + 1
            line += max(counts, key=lambda c: (counts[c], c == 'f'))
        out.append(line)
    return out


def fmt(name, rows, indent="    "):
    body = '\n'.join(indent + "    " + ' '.join(r) for r in rows)
    return "%sexport const %s = img`\n%s\n%s`\n" % (indent, name, body, indent)


def preview(sprites, path):
    from PIL import Image
    names = list(sprites)
    scale = 6
    img = Image.new("RGB", (len(names) * 34 * scale, 34 * scale), (40, 40, 60))
    for i, n in enumerate(names):
        rows = sprites[n]
        for y, r in enumerate(rows):
            for x, c in enumerate(r):
                col = PALETTE[c]
                if col:
                    for dy in range(scale):
                        for dx in range(scale):
                            img.putpixel(((i * 34 + 1 + x) * scale + dx, (1 + y) * scale + dy), col)
    img.save(path)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src = read_sprites(sys.argv[1])
    big, icons = {}, {}
    for const, cid in COPIED:
        big[cid] = src[const]
        icons[cid] = src[const + "_ICON"]
    for cid, fn in (("nessie", nessie), ("kraken", kraken),
                    ("mokele", mokele), ("ropen", ropen), ("yowie", yowie),
                    ("bunyip", bunyip), ("ogopogo", ogopogo), ("nandibear", nandibear),
                    ("yeti", yeti), ("kongamato", kongamato), ("velociraptor", velociraptor),
                    ("emela", emela), ("mbielu", mbielu), ("burrunjor", burrunjor), ("champ", champ),
                    ("tombstone", tombstone)):
        big[cid] = fn().rows()
        icons[cid] = shrink(big[cid])

    order = ["thunderbird", "tombstone", "kongamato",
             "bigfoot", "yowie", "burrunjor",
             "skunkape", "lizardman", "bunyip", "emela", "mbielu",
             "nessie", "kraken", "ogopogo", "champ",
             "mokele", "ropen", "nandibear", "yeti", "velociraptor"]
    out = ["// GENERATED by tools/build_art.py. Bigfoot, Thunderbird, Skunk Ape and Lizard Man",
           "// come from Cryptid Hunters; the others are drawn by the script.",
           "namespace Art {"]
    for cid in order:
        out.append(fmt(cid.upper(), big[cid]).rstrip("\n"))
        out.append(fmt(cid.upper() + "_ICON", icons[cid]).rstrip("\n"))
    for name, rows in TYPE_ICONS.items():
        out.append(fmt("TYPE_" + name, rows).rstrip("\n"))
    out.append("""
    // The 32x32 battle sprite for a cryptid id (facing right).
    export function sprite(id: string): Image {
        switch (id) {
%s
        }
        return BIGFOOT
    }

    // The 16x16 icon for a cryptid id.
    export function icon(id: string): Image {
        switch (id) {
%s
        }
        return BIGFOOT_ICON
    }

    export function typeIcon(t: CType): Image {
        switch (t) {
            case CType.Sky: return TYPE_SKY
            case CType.Woods: return TYPE_WOODS
            case CType.Swamp: return TYPE_SWAMP
            case CType.Water: return TYPE_WATER
            default: return TYPE_PREHISTORIC
        }
    }
}""" % ('\n'.join('            case "%s": return %s' % (c, c.upper()) for c in order),
        '\n'.join('            case "%s": return %s_ICON' % (c, c.upper()) for c in order)))
    open("art.ts", "w").write('\n'.join(out) + '\n')
    print("wrote art.ts")

    if "--preview" in sys.argv:
        p = sys.argv[sys.argv.index("--preview") + 1]
        allimg = {}
        for cid in order:
            allimg[cid] = big[cid]
        for cid in order:
            allimg[cid + "_i"] = icons[cid] + ['.' * 16] * 16
        preview(allimg, p)
        print("wrote", p)


if __name__ == "__main__":
    main()
