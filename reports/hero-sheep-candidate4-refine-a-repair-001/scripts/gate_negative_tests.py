#!/usr/bin/env python3
"""Negative tests for gate.py: every case must FAIL (exit != 0). Real execution."""
import json, struct, subprocess, sys, os, copy
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, 'baseline/sheep-candidate4-baseline-2bd53a9b.glb')
FINAL = os.path.join(ROOT, 'output/sheep-candidate4-a-repair.glb')
TMP = os.path.join(ROOT, 'test-results/negative')
os.makedirs(TMP, exist_ok=True)

def load(path):
    data = open(path, 'rb').read(); off = 12; js = None; binchunk = None
    while off < len(data):
        clen, ctype = struct.unpack('<II', data[off:off+8]); off += 8
        chunk = data[off:off+clen]; off += clen
        if ctype == 0x4E4F534A: js = json.loads(chunk)
        elif ctype == 0x004E4942: binchunk = chunk
    return js, binchunk

def save(js, binchunk, path):
    j = json.dumps(js).encode(); j += b' ' * ((4 - len(j) % 4) % 4)
    b = binchunk + b'\x00' * ((4 - len(binchunk) % 4) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(b))
    out += struct.pack('<II', len(j), 0x4E4F534A) + j
    out += struct.pack('<II', len(b), 0x004E4942) + b
    open(path, 'wb').write(out)

def run_gate(final, extra=None):
    cmd = [sys.executable, os.path.join(ROOT, 'scripts/gate.py'), BASE, final] + (extra or [])
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT)
    return r.returncode, r.stdout + r.stderr

js, binchunk = load(FINAL)
cases = []
def mutated(name, fn):
    j = copy.deepcopy(js); fn(j); path = os.path.join(TMP, name + '.glb')
    save(j, binchunk, path); cases.append((name, path, None))

mutated('no-plaque', lambda j: [n.update(name='RemovedPlaque') for n in j['nodes'] if n.get('name') == 'Plaque'])
mutated('no-redcord', lambda j: [n.update(name='RemovedCord') for n in j['nodes'] if n.get('name') == 'RedCord'])
mutated('no-animation-channels', lambda j: j['animations'][0].update(channels=j['animations'][0]['channels'][:10]))
mutated('missing-joints', lambda j: j['skins'][0].update(joints=j['skins'][0]['joints'][:8]))
cases.append(('bell-restored-baseline', BASE, None))
cases.append(('wrong-sha256', FINAL, ['0' * 64]))
cases.append(('nonexistent-input', os.path.join(TMP, 'does-not-exist.glb'), None))
corrupt = os.path.join(TMP, 'corrupt.glb'); open(corrupt, 'wb').write(b'not a glb at all')
cases.append(('corrupt-input', corrupt, None))

all_ok = True
for name, path, extra in cases:
    code, out = run_gate(path, extra)
    ok = code != 0
    all_ok = all_ok and ok
    print(f'NEGATIVE {name}: gate exit={code} expected!=0 -> {"PASS" if ok else "FAIL"}')
    open(os.path.join(TMP, name + '.log'), 'w').write(out)
print('NEGATIVE TESTS', 'ALL PASS' if all_ok else 'FAIL')
sys.exit(0 if all_ok else 1)
