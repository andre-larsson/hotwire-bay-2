"""Bay Talk's new voices: Drama 3 designs each from a description, with no reference clip, and the pick is by
measurement, not by ear (the user hears the voice in its lines afterwards).

Usage (with the Python of a Drama 3 install, as tools/talk_drama.py):
  ../drama3-tts/.venv/bin/python tools/talk_design.py [--seeds N]

For each voice in NEW (edit it for the next batch: the name it is cast under, the description, and a line in
character of ten seconds or so, without numbers, which becomes its reference), it renders N takes from the
description (6 by default), drops any that whisper does not hear word for word, that squeal or that run on,
clones a test line from each of the rest, and keeps those whose clone is still that voice (WavLM, STAY_MIN) and
says its words. Of those it picks the one least like the rest of the cast and the new voices picked before it.
It writes talk/refs/<voice>.1.flac and .txt, and talk/.cache/design/design.json (every candidate and its numbers).
The voice's `voice` and `drama` lines go in talk/script.txt by hand: the `drama` direction is PRE + the description.
caller16 to caller21 were made with the NEW below, on 2026-12-02."""
import json
import subprocess
import sys
import threading
import time
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parent.parent
WORK = REPO / 'talk/.cache/design'
STAY_MIN = 0.85
SEEDS = int(sys.argv[sys.argv.index('--seeds') + 1]) if '--seeds' in sys.argv else 6
sys.path.insert(0, str(REPO / 'tools'))
import talk_drama as td  # noqa: E402
from talk import DRAMA_SETTINGS, SCRIPT, parse  # noqa: E402

PRE = 'a real person phoning a radio show, '
NEW = {
    'caller16': ('Walt', 'a long-haul truck driver, a big man with a very deep, rumbling voice, slow and friendly',
                 "[friendly, in no hurry] Hal, good morning. I'm calling from the cab of my truck. I've driven this highway half my life, and I have never once seen my own car go past me. [amazed] Until today."),
    'caller17': ('Maeve', 'a florist from Dublin, a woman in her forties, quick, wry and warm, with an Irish accent',
                 "[warm and quick] Hello, Hal, it's me, from the flower shop. Lovely show. Now, somebody drove off in my van this morning, and there's a whole wedding's worth of lilies in the back of it. [dryly] They'll want water."),
    'caller18': ('Barbara', 'a woman in her sixties who runs a guest house, loud, hearty and bossy',
                 "[loud and brisk] Hal! Good, you're there. I run the guest house on the coast road. Breakfast is early, and I don't do it twice. [outraged] And one of my guests has just left in another guest's car!"),
    'caller19': ('Rex', 'a used-car salesman, a fast-talking man, smooth, loud and far too friendly',
                 "[far too friendly] Hal, my friend! Great show, great show. Listen, somebody drove a car off my lot last night without paying. Now, I admire the confidence. [smoothly] But I'd like the car back."),
    'caller20': ('Winston', 'a retired bus driver, an older Jamaican man, warm, unhurried and amused, with a Jamaican accent',
                 "[warm and amused] Good morning, Hal. I drove the town bus most of my life, you know. Nobody ever stole the bus. [chuckles] Now I'm retired, I buy one little car, and it's gone in a week."),
    'caller21': ('Ada', 'a student from Lagos, a young woman, bright, quick and sure of herself, with a Nigerian accent',
                 "[bright and quick] Hi, Hal! I'm calling between lectures, so I have to be fast. Somebody has taken my scooter, and I have an exam this afternoon. [firmly] Please tell them to bring it back by lunch."),
}
TEST = "[upset] Hi. I came out of the shop, and my car was gone. [in disbelief] Just gone."
SCENE = 'Scene: a phone-in on a local radio station. A listener has got through and is on the air.\nCharacters:\n- {name}: {desc}'

out = WORK / 'takes'
queue = WORK / 'queue'
out.mkdir(parents=True, exist_ok=True)
queue.mkdir(exist_ok=True)
for f in queue.iterdir():
    f.unlink()
voices, _, _, _ = parse(SCRIPT)
cast = [v for v in voices if voices[v].get('drama') is not None and v not in NEW]
say = subprocess.Popen([str(td.DRAMA3 / '.venv/bin/python'), str(td.DRAMA3 / 'say.py'), '--queue', str(queue)], cwd=str(td.DRAMA3),
                       stdout=subprocess.PIPE, stderr=open(WORK / 'say.log', 'a'), text=True)
said = {}


def listen():
    for line in say.stdout:
        if line.startswith('{'):
            r = json.loads(line)
            said[r.get('out')] = r
            print('  ' + Path(r.get('out', '?')).name, r.get('seconds'), r.get('finish'), r.get('error') or '', flush=True)


threading.Thread(target=listen, daemon=True).start()


def run(name, jobs):
    with open(queue / (name + '.jsonl'), 'w') as f:
        for j in jobs:
            f.write(json.dumps({**DRAMA_SETTINGS, **j}) + '\n')
    while not (queue / (name + '.done')).exists():
        if say.poll() is not None:
            sys.exit(f'Drama 3 stopped (exit {say.returncode})')
        time.sleep(2)
    time.sleep(0.5)


try:
    vm = td.Voices()
    # 1. candidates, from the description alone
    cands = [{'voice': v, 'seed': s, 'wav': str(out / f'{v}.s{s}.wav')} for v in NEW for s in range(1, SEEDS + 1)]
    todo = [c for c in cands if not Path(c['wav']).exists()]
    if todo:
        run('design', [{'scene': SCENE.format(name=NEW[c['voice']][0], desc=PRE + NEW[c['voice']][1]),
                        'text': NEW[c['voice']][0] + ': ' + NEW[c['voice']][2], 'out': c['wav'], 'seed': c['seed']} for c in todo])
    heard = td.whisper([c['wav'] for c in cands if Path(c['wav']).exists()], queue)
    for c in cands:
        if not Path(c['wav']).exists():
            c['fails'] = ['render']
            continue
        text = td.spoken(NEW[c['voice']][2])
        r = td.check({'voice': 'host', 'text': text}, c['wav'], heard[c['wav']], vm, [], said.get(c['wav'], {'finish': 'eos'}))
        c.update({k: r[k] for k in ('heard', 'errors', 'diff', 'seconds', 'tail', 'head', 'squeal', 'finish')})
        c['fails'] = [f for f in r['fails'] if f != 'voice']
        x = td.load16(c['wav'])
        c['emb'] = vm.emb(x)
        near = max((float(np.mean([c['emb'] @ e for e in vm.ref(o)])), o) for o in cast)
        c['near'] = [near[1], round(near[0], 3)]
    # 2. a line cloned from each candidate that passed: does it stay that voice?
    ok = [c for c in cands if not c['fails']]
    for c in ok:
        c['clone'] = c['wav'].replace('.wav', '.clone.wav')
    todo = [c for c in ok if not Path(c['clone']).exists()]
    if todo:
        run('clone', [{'text': '[' + PRE + NEW[c['voice']][1] + '] ' + TEST, 'out': c['clone'], 'seed': 1,
                       'refs': [[c['wav'], '<|speaker:0|> ' + td.spoken(NEW[c['voice']][2])]]} for c in todo])
    heard = td.whisper([c['clone'] for c in ok if Path(c['clone']).exists()], queue)
    for c in ok:
        if not Path(c['clone']).exists():
            c['stay'], c['clone_errors'] = 0.0, 99
            continue
        c['stay'] = round(float(vm.emb(td.load16(c['clone'])) @ c['emb']), 3)
        c['clone_errors'], c['clone_diff'] = td.word_errors(td.spoken(TEST), heard[c['clone']][0])
finally:
    (queue / 'STOP').write_text('')
    try:
        say.wait(timeout=120)
    except subprocess.TimeoutExpired:
        say.kill()

# 3. the pick: stays itself, then the least like the rest of the cast and like the new callers picked before it
picked = {}
for v in NEW:
    mine = [c for c in cands if c['voice'] == v]
    good = [c for c in mine if not c['fails'] and c.get('stay', 0) >= STAY_MIN and c.get('clone_errors', 9) == 0]
    for c in good:
        new = max((float(c['emb'] @ p['emb']) for p in picked.values()), default=0.0)
        c['far'] = round(max(c['near'][1], new), 3)
    for c in mine:
        print(v, 's%d' % c['seed'], 'fails', c['fails'], 'errors', c.get('errors'), c.get('diff'), 'secs', c.get('seconds'), 'squeal', c.get('squeal'),
              'near', c.get('near'), 'stay', c.get('stay'), 'clone', c.get('clone_errors'), 'far', c.get('far'), flush=True)
    if not good:
        print(v, 'NO candidate passed')
        continue
    best = min(good, key=lambda c: (c['far'], -c['stay']))
    picked[v] = best
    flac = REPO / 'talk/refs' / f'{v}.1.flac'
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', best['wav'], '-af', trim, '-ar', '44100', '-ac', '1', str(flac)], check=True)
    flac.with_suffix('.txt').write_text(td.spoken(NEW[v][2]) + '\n', encoding='utf-8')
    print(v, 'PICK seed', best['seed'], 'near', best['near'], 'stay', best['stay'], 'far', best['far'], flush=True)
(WORK / 'design.json').write_text(json.dumps([{k: v for k, v in c.items() if k != 'emb'} for c in cands], indent=1))
print('picked', {v: c['seed'] for v, c in picked.items()})
