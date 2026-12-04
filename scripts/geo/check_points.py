import json, sys
prov = json.load(open(sys.argv[1])); recs = json.load(open(sys.argv[2]))
def inside(x, y, r):
    c = False
    for i in range(len(r) - 1):
        (x1, y1), (x2, y2) = r[i], r[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def which(x, y):
    for f in prov['features']:
        for poly in f['geometry']['coordinates']:
            if inside(x, y, poly[0]): return f['properties']['name']
    return None
bad = 0
for r in recs:
    w = which(r['longitude'], r['latitude'])
    if w != r['province']: bad += 1; print(r['id'], r['name'], r['province'], '->', w, r['latitude'], r['longitude'])
print('cocok', len(recs) - bad, 'dari', len(recs))
