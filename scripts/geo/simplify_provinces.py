"""Sederhanakan batas provinsi geoBoundaries (IDN ADM1, OSM/ODbL) untuk peta web.
Douglas-Peucker per cincin, buang pulau sangat kecil, ganti nama ke bahasa Indonesia."""
import json, sys, math

SRC, OUT = sys.argv[1], sys.argv[2]
TOL = 0.004          # derajat, ~450 m
MIN_AREA = 0.0008    # derajat persegi (~10 km2) untuk pulau tambahan

NAMES = {
  'Aceh': 'Aceh', 'Bali': 'Bali', 'Bangka-Belitung Islands': 'Kepulauan Bangka Belitung', 'Banten': 'Banten',
  'Bengkulu': 'Bengkulu', 'Central Java': 'Jawa Tengah', 'Central Kalimantan': 'Kalimantan Tengah',
  'Central Sulawesi': 'Sulawesi Tengah', 'East Java': 'Jawa Timur', 'East Kalimantan': 'Kalimantan Timur',
  'East Nusa Tenggara': 'Nusa Tenggara Timur', 'Gorontalo': 'Gorontalo', 'Jakarta Special Capital Region': 'DKI Jakarta',
  'Jambi': 'Jambi', 'Lampung': 'Lampung', 'Maluku': 'Maluku', 'North Kalimantan': 'Kalimantan Utara',
  'North Maluku': 'Maluku Utara', 'North Sulawesi': 'Sulawesi Utara', 'North Sumatra': 'Sumatera Utara',
  'Papua': 'Papua', 'Riau': 'Riau', 'Riau Islands': 'Kepulauan Riau', 'South Kalimantan': 'Kalimantan Selatan',
  'South Sulawesi': 'Sulawesi Selatan', 'South Sumatra': 'Sumatera Selatan', 'Southeast Sulawesi': 'Sulawesi Tenggara',
  'Special Region of Yogyakarta': 'DI Yogyakarta', 'West Java': 'Jawa Barat', 'West Kalimantan': 'Kalimantan Barat',
  'West Nusa Tenggara': 'Nusa Tenggara Barat', 'West Papua': 'Papua Barat', 'West Sulawesi': 'Sulawesi Barat',
  'West Sumatra': 'Sumatera Barat',
}

def perp(p, a, b):
    (x, y), (x1, y1), (x2, y2) = p, a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == dy == 0: return math.hypot(x - x1, y - y1)
    t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))

def dp(pts, tol):
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        best, idx = 0, -1
        for i in range(s + 1, e):
            d = perp(pts[i], pts[s], pts[e])
            if d > best: best, idx = d, i
        if best > tol:
            keep[idx] = True; stack += [(s, idx), (idx, e)]
    return [p for p, k in zip(pts, keep) if k]

def area(r):
    return abs(sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))) / 2

def ring(r):
    s = dp(r, TOL)
    if len(s) < 4: return None
    return [[round(x, 3), round(y, 3)] for x, y in s]

d = json.load(open(SRC))
out = []
for f in d['features']:
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    polys = sorted(polys, key=lambda p: -area(p[0]))
    res = []
    for i, p in enumerate(polys):
        if i > 0 and area(p[0]) < MIN_AREA: continue
        outer = ring(p[0])
        if not outer: continue
        res.append([outer])  # lubang (danau) diabaikan pada skala ini
    name = NAMES[f['properties']['shapeName']]
    out.append({'type': 'Feature', 'properties': {'name': name, 'iso': f['properties'].get('shapeISO')}, 'geometry': {'type': 'MultiPolygon', 'coordinates': res}})
json.dump({'type': 'FeatureCollection', 'source': 'geoBoundaries gbOpen IDN ADM1 (OpenStreetMap, ODbL 1.0), tahun batas 2017, disederhanakan', 'features': out}, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'provinsi')
