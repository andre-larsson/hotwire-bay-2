"""Bay Talk's Drama 3 voices: renders takes of the lines of every voice with `drama` in talk/script.txt, with
Fish Audio Drama 3, checks each take, and keeps the first that passes, for tools/talk.py to pack.

Usage (with the Python of a Drama 3 install, ../drama3-tts or $DRAMA3_DIR, and whisper.cpp at ../whisper.cpp):
  ../drama3-tts/.venv/bin/python tools/talk_drama.py                  every line without a passing take
  ../drama3-tts/.venv/bin/python tools/talk_drama.py --only host      one voice
  ../drama3-tts/.venv/bin/python tools/talk_drama.py --ids 'brk\\.'    the lines whose voice/id matches
  ../drama3-tts/.venv/bin/python tools/talk_drama.py --report         what has a take, and what failed and why

Drama 3 needs the whole GPU and about 36 GB of free RAM, and takes 5 to 8 minutes to load (../drama3-tts/say.py
keeps it loaded while this script hands it one round of takes after another). It renders at about 0.6 times real
time. Each round gives every line still lacking a take its next seed, up to --seeds. A take passes when:
  words   whisper (large-v3-turbo) hears the words of the line, directions left out (a number heard as digits
          counts as its words, and "Hal" heard as "how", "hell" or "howl" as Hal)
  voice   it sounds at least VOICE_MIN like its own references (WavLM speaker vectors), and not more than
          VOICE_MARGIN more like another voice's (the speaker vectors tell the women of the cast apart poorly)
  length  it ends before the length cap, and has no more than TAIL_MAX of sound after the last word
  squeal  no loud, high, tonal stretch longer than SQUEAL_MAX (Dia once whistled where a sigh should be)
A line with no passing take after --seeds keeps its best take, and --report lists it: listen to it, then change
the line's direction, or render more seeds.
Takes and their checks live in talk/.cache/drama (not in git): <key>.s<seed>.wav and <key>.json.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import threading
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from talk import DRAMA, DRAMA_SETTINGS, SCRIPT, drama_key, drama_refs, drama_text, has_slot, parse, spoken  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DRAMA3 = Path(os.environ.get('DRAMA3_DIR', ROOT.parent / 'drama3-tts'))
WHISPER = Path(os.environ.get('WHISPER_DIR', ROOT.parent / 'whisper.cpp'))
VOICE_MIN, VOICE_MARGIN, TAIL_MAX, HEAD_MAX, SQUEAL_MAX = 0.80, 0.03, 1.2, 2.0, 0.2


# ---- the checks -----------------------------------------------------------------
NUMW = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen '
           'eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand oh'.split())
SAME = {'colour': 'color', 'colours': 'colors', 'programme': 'program', 'ok': 'okay', 'centre': 'center', 'harbour': 'harbor',
        'neighbourhood': 'neighborhood', 'neighbourhoods': 'neighborhoods', 'tyres': 'tires', 'tyre': 'tire', 'mr': 'mister',
        'how': 'hal', 'hell': 'hal', 'howl': 'hal', 'hall': 'hal', 'al': 'hal', 'hel': 'hal', 'hello': 'hello',
        # words that sound the same, which whisper cannot tell apart
        'lyle': 'lisle', 'fair': 'fare', 'kerb': 'curb', 'jo': 'joe', 'passed': 'past', 'wait': 'weight', 'waite': 'weight', 'inquiries': 'enquiries', 'inquiry': 'enquiry', 'peel': 'peal', 'jim': 'gym', 'metal': 'medal', 'than': 'then', 'vaults': 'volts',
        # British spellings whisper may write the American way
        'manoeuvre': 'maneuver', 'signalled': 'signaled', 'signalling': 'signaling', 'metres': 'meters', 'kilometres': 'kilometers', 'realise': 'realize', 'realised': 'realized'}
ARTICLES = {'a', 'an', 'the'}
ORDINALS = {'1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth', '7th': 'seventh', '8th': 'eighth',
            '9th': 'ninth', '10th': 'tenth', '11th': 'eleventh', '12th': 'twelfth'}


def words_of(text):
    text = re.sub(r'\([^)]*\)|\[[^\]]*\]|\*[^*]*\*', ' ', text.lower())   # what whisper writes for a sound: (laughs) [sighs]
    text = text.replace('a.m.', 'am').replace('p.m.', 'pm').replace('’', "'").replace('-', ' ').replace('&', ' and ')   # "Paint & Plates"
    text = re.sub(r'\bno\.\s*(?=[0-9])', 'number ', text)   # "Roadblock No. 9"
    text = re.sub(r'\$\s*([0-9]+)', r'\1 dollars', text)   # "Ten Dollars Each Way" heard as "$10 each way"
    text = re.sub(r'\b[0-9]+(?:st|nd|rd|th)\b', lambda m: ORDINALS.get(m.group(0), m.group(0)), text)   # "Fifth Time Past" heard as "5th"
    text = re.sub(r'(?<=[0-9])(?=[a-z])|(?<=[a-z])(?=[0-9])', ' ', text)   # "1090am"
    out = []
    for w in re.findall(r"[a-z0-9']+", text):
        w = w.strip("'")
        if w.endswith("'s") and len(w) > 2:   # "the car's here" heard as "the car is here"
            out += [SAME.get(w[:-2], w[:-2]), 'is']
        elif w:
            out.append(SAME.get(w, w))
    return out


def word_errors(script, heard):
    import difflib
    a, b = words_of(script), words_of(heard)
    errs, notes = 0, []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == 'equal':
            continue
        sa, sb = a[i1:i2], b[j1:j2]
        if all(w in ARTICLES for w in sa + sb):
            continue   # an "a" dropped or added
        if sb and all(re.fullmatch(r'[0-9]+(st|nd|rd|th)?|am|pm', w) for w in sb) and all(w in NUMW or w in ('am', 'pm') for w in sa):
            continue   # "ten ninety am" heard as "1090 am"
        if any(re.fullmatch(r'[0-9]+', w) for w in sb) and any(w in NUMW for w in sa):   # numbers in a wider difference
            sa, sb = [w for w in sa if w not in NUMW], [w for w in sb if not re.fullmatch(r'[0-9]+', w)]
            if not sa and not sb:
                continue
        ja, jb = ''.join(sa), ''.join(sb)
        if ja and jb and (ja == jb or (ja[:2] == jb[:2] and abs(len(ja) - len(jb)) <= 2 and difflib.SequenceMatcher(a=ja, b=jb).ratio() >= 0.82)):
            continue   # the same sound spelt another way: "bay talk" as "baytalk", "Starlite" as "Starlight", "Ansel" as "Ansell"
        errs += max(len(sa), len(sb))
        notes.append(f"{' '.join(sa) or '-'} -> {' '.join(sb) or '-'}")
    return errs, notes


def load16(wav):
    import soundfile as sf
    import torch
    import torchaudio
    x, sr = sf.read(str(wav), dtype='float32', always_2d=True)
    x = torch.from_numpy(x.mean(1))
    return torchaudio.functional.resample(x, sr, 16000).numpy() if sr != 16000 else x.numpy()


def squeal(x, sr=16000):
    """The longest loud, high, tonal stretch, in seconds: 40 ms Hann frames, 20 ms apart, of the clip at its peak."""
    x = np.asarray(x, np.float64)
    if not len(x) or np.abs(x).max() <= 0:
        return 0.0
    x = x / np.abs(x).max()
    n, h = int(0.040 * sr), int(0.020 * sr)
    if len(x) < n:
        return 0.0
    win, f = np.hanning(n), np.fft.rfftfreq(n, 1 / sr)
    frames = np.stack([x[s:s + n] * win for s in range(0, len(x) - n + 1, h)])
    rms = np.sqrt((frames ** 2).mean(1))
    p = np.abs(np.fft.rfft(frames, axis=1)) ** 2 + 1e-20
    high = p[:, f > 1500].sum(1) / p.sum(1)
    band = p[:, (f >= 300) & (f <= 8000)]
    flat = np.exp(np.log(band).mean(1)) / band.mean(1)
    bad = (rms > 0.08) & (high > 0.4) & (flat < 0.4)
    best = cur = 0
    for b in bad:
        cur = cur + 1 if b else 0
        best = max(best, cur)
    return best * h / sr   # at 16 kHz: the spec was written at the takes' own rate, and agrees within a frame


class Voices:
    """WavLM speaker vectors, on the CPU (the GPU is Drama 3's)."""
    def __init__(self):
        os.environ.setdefault('HF_HUB_OFFLINE', '1')
        import torch
        from transformers import AutoFeatureExtractor, WavLMForXVector
        torch.set_num_threads(8)
        self.torch = torch
        self.fe = AutoFeatureExtractor.from_pretrained('microsoft/wavlm-base-plus-sv')
        self.net = WavLMForXVector.from_pretrained('microsoft/wavlm-base-plus-sv').eval()
        self.refs = {}

    def emb(self, x):
        with self.torch.inference_mode():
            e = self.net(**self.fe(x, sampling_rate=16000, return_tensors='pt')).embeddings[0]
        return (e / e.norm()).numpy()

    def ref(self, name):
        if name not in self.refs:
            self.refs[name] = [self.emb(load16(f)) for f, _ in drama_refs(name)]
        return self.refs[name]

    def like(self, x, name):
        e = self.emb(x)
        return float(np.mean([e @ r for r in self.ref(name)]))


def whisper(wavs, tmp):
    """Word by word, with times: {wav: (text, [(word, t0, t1), ...])}."""
    out, todo = {}, []
    for w in wavs:
        w16 = tmp / (Path(w).stem + '.16k.wav')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(w), '-ar', '16000', '-ac', '1', str(w16)], check=True)
        todo.append((w, w16))
    cmd = [str(WHISPER / 'build/bin/whisper-cli'), '-m', str(WHISPER / 'models/ggml-large-v3-turbo.bin'), '-l', 'en', '-t', '16',
           '-np', '-ml', '1', '-sow', '-oj', '-dtw', 'large.v3.turbo']
    for _, w16 in todo:
        cmd += ['-f', str(w16)]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for w, w16 in todo:
        r = json.loads(Path(str(w16) + '.json').read_text(errors='replace'))
        words = [(s['text'].strip(), s['offsets']['from'] / 1000, s['offsets']['to'] / 1000) for s in r['transcription'] if s['text'].strip()]
        out[w] = (''.join(s['text'] for s in r['transcription']).strip(), words)
    return out


def check(job, wav, heard, vm, others, said):
    x = load16(wav)
    dur = len(x) / 16000
    text, words = heard
    errs, notes = word_errors(spoken(job['text']), text)
    cap = 3.0 + 0.9 * len(spoken(job['text']).split())   # say.py's own cap: a take that reaches it never ended
    env = np.sqrt(np.convolve(x * x, np.ones(160) / 160, mode='same'))
    loud = np.nonzero(env > env.max() * 10 ** (-35 / 20))[0] / 16000 if env.max() > 0 else np.array([0.0])
    real = [w for w in words if re.search(r'[a-z0-9]', w[0].lower())]
    tail = float(loud[-1] - real[-1][2]) if real else dur
    head = float(real[0][1] - loud[0]) if real else dur
    own = vm.like(x, job['voice'])
    near = max(((vm.like(x, o), o) for o in others if o != job['voice']), default=(0.0, ''))
    r = {'heard': text, 'errors': errs, 'diff': notes, 'seconds': round(dur, 2), 'tail': round(tail, 2), 'head': round(head, 2),
         'voice': round(own, 3), 'nearest': [near[1], round(near[0], 3)], 'squeal': round(squeal(x), 2),
         'finish': said.get('finish'), 'error': said.get('error')}
    fails = []
    if said.get('error') or not len(x):
        fails.append('render')
    if errs:
        fails.append('words')
    if own < VOICE_MIN or own < near[0] - VOICE_MARGIN:
        fails.append('voice')
    if dur >= cap * 0.98 or tail > TAIL_MAX or head > HEAD_MAX:
        fails.append('length')
    if r['squeal'] > SQUEAL_MAX:
        fails.append('squeal')
    r['fails'] = fails
    return r


# ---- the rounds -----------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--only', help='one voice')
    ap.add_argument('--ids', help='a regular expression the voice/id must match')
    ap.add_argument('--seeds', type=int, default=5, help='the most takes a line gets (default 5)')
    ap.add_argument('--report', action='store_true')
    ap.add_argument('--recheck', action='store_true', help='check the takes already rendered again (after a change to the checks), and pick again')
    args = ap.parse_args()
    voices, slots, fills, lines = parse(SCRIPT)
    drama = [v for v in voices if voices[v].get('drama') is not None]
    jobs = []
    for l in lines:
        if l['voice'] not in drama or has_slot(l['text']) or (args.only and l['voice'] != args.only):
            continue
        if args.ids and not re.search(args.ids, l['voice'] + '/' + l['id']):
            continue
        v = voices[l['voice']]
        jobs.append({'voice': l['voice'], 'id': l['id'], 'text': l['text'], 'key': drama_key(l['voice'], v, l['text']),
                     'prompt': drama_text(v, l['text'])})
    DRAMA.mkdir(parents=True, exist_ok=True)
    state = lambda j: json.loads((DRAMA / (j['key'] + '.json')).read_text()) if (DRAMA / (j['key'] + '.json')).exists() else {'takes': {}}
    if args.report:
        report(jobs, state)
        return
    if args.recheck:
        recheck(jobs, state, voices, drama)
        return
    todo = [j for j in jobs if state(j).get('pick') is None or not state(j).get('passed')]
    todo = [j for j in todo if len(state(j)['takes']) < args.seeds]
    print(f'{len(jobs)} lines for Drama 3, {len(todo)} without a passing take', flush=True)
    if not todo:
        return
    queue = DRAMA / 'queue'
    queue.mkdir(exist_ok=True)
    for f in queue.iterdir():
        f.unlink()
    log = open(DRAMA / 'say.log', 'a')
    say = subprocess.Popen([str(DRAMA3 / '.venv/bin/python'), str(DRAMA3 / 'say.py'), '--queue', str(queue)], cwd=str(DRAMA3),
                           stdout=subprocess.PIPE, stderr=log, text=True)
    said = {}

    def listen():   # say.py's report of each take, as it comes
        for line in say.stdout:
            if line.startswith('{'):
                r = json.loads(line)
                said[r.get('out')] = r
                if 'seconds' in r:
                    print(f'  {Path(r["out"]).name}: {r["seconds"]} s in {r["render_s"]} s', flush=True)
    threading.Thread(target=listen, daemon=True).start()
    vm = Voices()
    refs = {v: [[str(f), t if t.startswith('<|speaker:') else '<|speaker:0|> ' + t] for f, t in drama_refs(v)] for v in drama}
    t0 = time.time()
    try:
        for rnd in range(args.seeds):
            pending = [j for j in todo if (state(j).get('passed') is None or not state(j)['passed']) and len(state(j)['takes']) < args.seeds]
            if not pending:
                break
            pending = [j for j in pending if str(seed_of(state(j), rnd)) not in state(j)['takes']]
            if not pending:
                continue   # this round's seed is taken already (a second run with more --seeds)
            name = f'r{rnd}-{int(time.time())}'
            with open(queue / (name + '.jsonl'), 'w') as f:
                for j in pending:
                    s = seed_of(state(j), rnd)
                    f.write(json.dumps({'text': j['prompt'], 'out': str(DRAMA / f'{j["key"]}.s{s}.wav'), 'refs': refs[j['voice']], 'seed': s,
                                        **DRAMA_SETTINGS}) + '\n')
            print(f'round {rnd + 1}: {len(pending)} takes', flush=True)
            while not (queue / (name + '.done')).exists():
                if say.poll() is not None:
                    sys.exit(f'Drama 3 stopped (exit {say.returncode}): see {DRAMA / "say.log"}')
                time.sleep(2)
            time.sleep(0.5)   # the last report
            wavs = [str(DRAMA / f'{j["key"]}.s{seed_of(state(j), rnd)}.wav') for j in pending]
            heard = whisper([w for w in wavs if Path(w).exists()], queue)
            npass = 0
            for j, w in zip(pending, wavs):
                st = state(j)
                s = seed_of(st, rnd)
                r = check(j, w, heard.get(w, ('', [])), vm, drama, said.get(w, {})) if Path(w).exists() else {'fails': ['render'], 'error': said.get(w, {}).get('error')}
                st.update({'voice': j['voice'], 'id': j['id'], 'text': j['text'], 'prompt': j['prompt']})
                st['takes'][str(s)] = r
                if not r['fails']:
                    st['pick'], st['passed'] = s, True
                    npass += 1
                elif not st.get('passed'):   # the best so far: fewest failed checks, then fewest wrong words
                    best = min(st['takes'].items(), key=lambda kv: (len(kv[1]['fails']), kv[1].get('errors', 99), -kv[1].get('voice', 0), int(kv[0])))
                    st['pick'], st['passed'] = (int(best[0]) if 'render' not in best[1]['fails'] else None), False
                (DRAMA / (j['key'] + '.json')).write_text(json.dumps(st, indent=1))
            print(f'round {rnd + 1}: {npass} of {len(pending)} passed, {(time.time() - t0) / 60:.0f} min so far', flush=True)
    finally:
        (queue / 'STOP').write_text('')
        try:
            say.wait(timeout=120)
        except subprocess.TimeoutExpired:
            say.kill()
    report(jobs, state)


def recheck(jobs, state, voices, drama):
    import tempfile
    vm = Voices()
    todo = [(j, s) for j in jobs for s in state(j)['takes']]
    with tempfile.TemporaryDirectory() as d:
        heard = whisper([str(DRAMA / f'{j["key"]}.s{s}.wav') for j, s in todo if (DRAMA / f'{j["key"]}.s{s}.wav').exists()], Path(d))
    for j in jobs:
        st = state(j)
        if not st['takes']:
            continue
        for s, old in st['takes'].items():
            w = str(DRAMA / f'{j["key"]}.s{s}.wav')
            if Path(w).exists():
                st['takes'][s] = check(j, w, heard.get(w, ('', [])), vm, drama, {'finish': old.get('finish'), 'error': old.get('error')})
        good = sorted(int(s) for s, t in st['takes'].items() if not t['fails'])
        if good:
            st['pick'], st['passed'] = good[0], True
        else:
            best = min(st['takes'].items(), key=lambda kv: (len(kv[1]['fails']), kv[1].get('errors', 99), -kv[1].get('voice', 0), int(kv[0])))
            st['pick'], st['passed'] = (int(best[0]) if 'render' not in best[1]['fails'] else None), False
        (DRAMA / (j['key'] + '.json')).write_text(json.dumps(st, indent=1))
    report(jobs, state)


def seed_of(st, rnd):
    return rnd + 1


def report(jobs, state):
    ok = [j for j in jobs if state(j).get('passed')]
    kept = [j for j in jobs if state(j).get('pick') is not None and not state(j).get('passed')]
    none = [j for j in jobs if state(j).get('pick') is None]
    print(f'{len(ok)} of {len(jobs)} lines have a passing take; {len(kept)} keep their best failed take; {len(none)} have none')
    for j in kept:
        st = state(j)
        t = st['takes'][str(st['pick'])]
        print(f'  kept   {j["voice"]}/{j["id"]} seed {st["pick"]}: {", ".join(t["fails"])}  {"; ".join(t.get("diff", []))}  voice {t.get("voice")} '
              f'(nearest {t.get("nearest")}) {t.get("seconds")} s tail {t.get("tail")} squeal {t.get("squeal")}')
    for j in none:
        print(f'  none   {j["voice"]}/{j["id"]}')


if __name__ == '__main__':
    main()
