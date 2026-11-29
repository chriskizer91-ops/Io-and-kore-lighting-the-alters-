# coatlib.py: reads Noi's baked data (noi-data.js) for the coat maker: his clothes' points in his own space and his
# bones' rest places. Units: his own template metres (the game scales him by D.scale), x to his left, y up, z forward.
import json, base64, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
def load():
    s = open(os.path.join(HERE, '..', 'noi-data.js')).read(); s = s[s.index('export default ') + 15:].rstrip().rstrip(';')
    return json.loads(s)
def mesh_points(D, name):
    m = next(m for m in D['meshes'] if m['name'] == name)
    p = np.frombuffer(base64.b64decode(m['pos']), dtype=np.uint16).reshape(-1, 3).astype(np.float64) / 65535
    return np.array(m['lo']) + p * np.array(m['span'])
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz])
def qrot(q, v):
    x, y, z, w = q; u = np.array([x, y, z]); return v + 2 * np.cross(u, np.cross(u, v) + w * v)
def bones_world(D):
    B = D['bones']; P = [None] * len(B); Q = [None] * len(B)
    for i, b in enumerate(B):
        p = np.array(b['p']) * (np.array(B[b['parent']]['s']) if b['parent'] >= 0 else 1)
        if b['parent'] < 0: P[i] = p; Q[i] = np.array(b['q'])
        else: P[i] = P[b['parent']] + qrot(Q[b['parent']], p); Q[i] = qmul(Q[b['parent']], np.array(b['q']))
    return {b['name']: (i, P[i]) for i, b in enumerate(B)}
def mesh_tris(D, name):
    m = next(m for m in D['meshes'] if m['name'] == name)
    idx = np.frombuffer(base64.b64decode(m['idx']), dtype=np.uint32 if m['wide'] else np.uint16).reshape(-1, 3)
    return mesh_points(D, name), idx
def surface_samples(D, names, n=250000, seed=1):
    # points spread evenly over the surfaces of these meshes (so thin, sparse meshes still measure true)
    rng = np.random.default_rng(seed); out = []
    for name in names:
        P, T = mesh_tris(D, name); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
        area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; k = max(1000, int(n * area.sum() / 0.5))
        pick = rng.choice(len(T), size=k, p=area / area.sum()); u, v = rng.random(k), rng.random(k); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
        out.append(a[pick] + (b[pick] - a[pick]) * u[:, None] + (c[pick] - a[pick]) * v[:, None])
    return np.vstack(out)
