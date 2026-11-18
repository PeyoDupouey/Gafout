"""
Génère le logo « gaf[sortie de secours]ut » en SVG : les lettres d'Instrument Sans (graisse 700)
sont converties en tracés, comme dans un vrai fichier de logo (aucune police nécessaire pour l'afficher).
Sortie : src/lib/brand/wordmark.ts (tracés et dimensions, utilisés par Logo.astro).
Usage : python3 -I scripts/brand/make-wordmark.py   (nécessite fonttools et brotli)
"""
import re, json, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = pathlib.Path(__file__).resolve().parents[2]
font = instantiateVariableFont(TTFont(ROOT / 'public/fonts/instrument-sans-latin-wght.woff2'), {'wght': 700})
upm = font['head'].unitsPerEm
gs = font.getGlyphSet(); cmap = font.getBestCmap(); hmtx = font['hmtx']
TRACK = -0.05 * upm            # letter-spacing -0.05em, comme les titres
SIGN = 0.70 * upm              # le panneau fait 0,7 em de côté
GAP_L, GAP_R = 0.06 * upm, 0.04 * upm
DROP = 0.02 * upm              # descend légèrement sous la ligne de base, comme un « o »
asc, desc = 1.0 * upm * 0.98, 0.25 * upm  # cadre vertical : hampe du f/t à la queue du g

x = 0.0; paths = []
def glyph(ch):
    global x
    name = cmap[ord(ch)]
    pen = SVGPathPen(gs)
    # SVG : y vers le bas ; on retourne le glyphe et on le place sur la ligne de base y = asc
    gs[name].draw(TransformPen(pen, (1, 0, 0, -1, x, asc)))
    paths.append(pen.getCommands())
    x += hmtx[name][0] + TRACK
for ch in 'gaf': glyph(ch)
x -= TRACK
sign_x = x + GAP_L; sign_y = asc - SIGN + DROP
x = sign_x + SIGN + GAP_R
for ch in 'ut': glyph(ch)
width = x - TRACK
d = ' '.join(paths)
def r(v): return round(v, 1)
out = f'''/** Généré par scripts/brand/make-wordmark.py : ne pas modifier à la main. */
export const WORDMARK = {json.dumps({'width': r(width), 'height': r(asc + desc), 'letters': d, 'sign': {'x': r(sign_x), 'y': r(sign_y), 'size': r(SIGN)}})} as const;
'''
(ROOT / 'src/lib/brand/wordmark.ts').write_text(out)
print('ok', r(width), r(asc + desc), len(d))
