"""Bay Talk's voices: packs talk/script.txt into radio/talk/<voice>.js, with Kokoro and Fish Audio Drama 3.

Usage (with the Python of a Kokoro install, kokoro-onnx and misaki, at ../kokoro-tts or $KOKORO_DIR):
  ../kokoro-tts/.venv/bin/python tools/talk.py              render what changed and write every pack
  ../kokoro-tts/.venv/bin/python tools/talk.py --only host  one voice
  ../kokoro-tts/.venv/bin/python tools/talk.py --preview    also write talk/preview.mp3, a few sentences put
                                                            together the way the game does it

The script has these kinds of entry (see the top of talk/script.txt):
  voice NAME KOKORO_VOICE SPEED us|gb         a voice of the cast
  drama NAME: [direction]                     the voice's whole lines come from Drama 3 (tools/talk_drama.py renders
                                              and checks them; run it first), cloned from talk/refs/NAME.*.flac, with
                                              the direction in front of every line. Kokoro still makes its fallback.
  slot NAME = TEXT                            the stand-in a line is rendered with where {NAME} is
  fill KIND VOICE,VOICE: CARRIER              a set of fillers: CARRIER has <{}> where the value goes and the
      key = spoken text                       clip is cut, and the values follow, one per indented line
  split KIND                                  the whole lines made for each value of KIND go into a pack of their
                                              own for each value, <voice>.<value>.js (a county has one city)
The fillers, and the lines with slots they go into, are the fallback for a browser with no English voice (the
station computer reads names otherwise): they go into <voice>.cut.js.
  == VOICE                                    the lines of a voice follow, one `id: text` per line
  == piece ID: SHOW[; needs PLACE]            a long-form piece: `VOICE: text` lines in the order they are spoken,
                                              numbered ID.01, ID.02... (`comp: text` is the station computer's, read
                                              only where there is one). Whole lines only. Each piece goes into a pack of
                                              its own, radio/talk/piece.<ID>.js, with its order, and the list of them
                                              into radio/talk/pieces.js; a piece with a line that has no take yet is
                                              left out (with a note), and the voices are written all the same.
                                              `needs bridge` (or toll, saltmere): only in a county that has it.
A line is rendered whole, with every {slot} filled by its stand-in, and cut into the pieces between the slots.
The game plays the pieces with the fillers it picks in between. Kokoro reports how many frames (600 samples at
24 kHz) each phoneme lasts, which is where the cuts go. A line with {KIND*} is instead rendered whole once for
each value of the fill KIND, as `id@key`: no cut, for names with few values (the city, the hour).
The host also gets `song.in@<station>/<id>` and `song.out@<station>/<id>` for every piece and song of the music
stations (src/15-scores.js, src/15-tracks.js), for the request line, and a caller asks for each one by name,
`c.req.song@<station>/<id>`, and for each artist, `c.req.by@<artist>` (ASK_SONG, ASK_BY: two callers ask for each,
in two wordings, picked by a hash of the key, so a new song moves no other line): run this again after a new song comes in.

Directions for Drama 3 go in the text, in its own syntax: [sighs] or [annoyed] where they act, a [style] at the
start for the whole line, <whisper>...</whisper> round words. Kokoro leaves them out.

A pack is `TALKPACK(voice, { key: [[seconds, base64 mp3], ...] })`. Each clip is an MP3 at 16 kHz that begins with
a click 20 ms in and the speech 80 ms after the click: the game finds the click (the first loud sample), so a
decoder that keeps the encoder's delay cannot shift a cut.
"""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
KOKORO = Path(os.environ.get('KOKORO_DIR', ROOT.parent / 'kokoro-tts'))
SCRIPT = ROOT / 'talk' / 'script.txt'
CACHE = ROOT / 'talk' / '.cache'
OUT = ROOT / 'radio' / 'talk'
SR, HOP, OUT_SR, KBPS = 24000, 600, 16000, '24k'
LUFS = -16.0
CLICK_AT, CLICK_GAP = 0.02, 0.08


# ---- the script ----------------------------------------------------------------
NEEDS = {'bridge', 'toll', 'saltmere'}   # what a piece may need the county to have (PIECE_NEEDS in 15-talk.js)
PIECES = {}   # the long-form pieces of the script, by id: {'show', 'steps': [[voice, line id] or ['comp', text]]}, filled by parse


def parse(path):
    voices, slots, fills, lines, split = {}, {}, [], [], set()
    cur, who, piece = None, None, None
    PIECES.clear()
    for n, raw in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if not raw.strip() or raw.lstrip().startswith('#'):
            continue
        bad = lambda msg: sys.exit(f'{path.name}:{n}: {msg}')
        if raw[0] in ' \t':
            if not cur:
                bad('an indented value outside a fill')
            k, _, v = raw.strip().partition('=')
            cur['values'].append((k.strip(), (v or k).strip()))
            continue
        cur = None
        s = raw.split('#')[0].rstrip() if ' #' in raw else raw.rstrip()
        if s.startswith('voice '):
            p = s.split()
            if len(p) != 5:
                bad('voice NAME KOKORO SPEED us|gb')
            voices[p[1]] = {'name': p[1], 'kokoro': p[2], 'speed': float(p[3]), 'gb': p[4] == 'gb'}
        elif s.startswith('drama '):
            name, _, direction = s[6:].partition(':')
            if name.strip() not in voices:
                bad('drama: no voice ' + name.strip())
            voices[name.strip()]['drama'] = direction.strip()
        elif s.startswith('split '):
            split.add(s[6:].strip())
        elif s.startswith('slot '):
            k, _, v = s[5:].partition('=')
            slots[k.strip()] = v.strip()
        elif s.startswith('fill '):
            head, _, carrier = s[5:].partition(':')
            kind, vs = head.split(None, 1)
            if '<{}>' not in carrier:
                bad('a fill carrier needs <{}>')
            cur = {'kind': kind, 'voices': [v.strip() for v in vs.split(',')], 'carrier': carrier.strip(), 'values': []}
            fills.append(cur)
        elif s.startswith('== piece '):
            pid, _, show = s[9:].partition(':')
            pid, who = pid.strip(), None
            show, _, opts = show.partition(';')
            needs = re.findall(r'\bneeds (\w+)', opts)
            if not re.fullmatch(r'[a-z0-9-]+(\.[a-z0-9-]+)+', pid) or pid in PIECES:
                bad('== piece ID: SHOW, with a new id such as theatre.1')
            if any(x not in NEEDS for x in needs) or len(needs) != len(re.findall(r'\S+', opts)) // 2:
                bad('; needs ' + ' or '.join(sorted(NEEDS)))
            piece = PIECES[pid] = {'show': show.strip() or 'Bay Talk', 'steps': [], 'needs': needs}
        elif s.startswith('== '):
            piece = None
            who = [w.strip() for w in s[3:].split(',')]
            for w in who:
                if w not in voices:
                    bad(f'no voice {w}')
        elif piece is not None:   # a line of a piece: VOICE: text
            v, _, text = s.partition(':')
            v, text = v.strip(), text.strip()
            if v == 'comp' and text:
                piece['steps'].append(['comp', text])
                continue
            if v not in voices or not text:
                bad('expected VOICE: text in a piece')
            if re.search(r'\{\w+\*?\}', text):
                bad('a piece plays whole: no {slots}')
            lid = f'{pid}.{sum(1 for x in piece["steps"] if x[0] != "comp") + 1:02d}'
            piece['steps'].append([v, lid])
            lines.append({'voice': v, 'id': lid, 'text': text, 'n': n, 'piece': pid})
        else:
            if not who:
                bad('a line before any == VOICE')
            i, _, text = s.partition(':')
            if not text.strip() or ' ' in i.strip():
                bad('expected id: text')
            for m in re.findall(r'\{(\w+)\}', text):
                if m not in slots:
                    bad(f'no slot {m}')
            whole = re.findall(r'\{(\w+)\*\}', text)
            if len(whole) > 1:
                bad('one {KIND*} a line')
            for w in who:
                if not whole:
                    lines.append({'voice': w, 'id': i.strip(), 'text': text.strip(), 'n': n})
                    continue
                f = next((f for f in fills if f['kind'] == whole[0] and w in f['voices']), None)
                if not f:
                    bad(f'no fill {whole[0]} for {w}')
                for k, spoken in f['values']:
                    lines.append({'voice': w, 'id': i.strip() + '@' + k, 'text': text.strip().replace('{' + whole[0] + '*}', spoken), 'n': n,
                                  'part': slug(k) if whole[0] in split else None})
    for f in fills:
        for v in f['voices']:
            if v not in voices:
                sys.exit(f'fill {f["kind"]}: no voice {v}')
    for t in songs():
        own = OWN if t['by'] == HOSTS_BY else None
        lines.append({'voice': 'host', 'id': 'song.in@' + t['key'], 'text': (own['in'] if own else "Here's {title}, by {by}.").format(**t), 'n': 0})
        lines.append({'voice': 'host', 'id': 'song.out@' + t['key'], 'text': (own['out'] if own else "That was {title}, by {by}.").format(**t), 'n': 0})
        for c, ask in zip(askers(t['key'], wave([t['key']])), own['song'] if own else asks(t['key'], ASK_SONG)):
            lines.append({'voice': c, 'id': 'c.req.song@' + t['key'], 'text': ask.format(**t), 'n': 0})
    for by in sorted({t['by'] for t in songs()}):
        for c, ask in zip(askers('by ' + by, wave([t['key'] for t in songs() if t['by'] == by])), OWN['by'] if by == HOSTS_BY else asks(by, ASK_BY)):
            lines.append({'voice': c, 'id': 'c.req.by@' + slug(by), 'text': ask.format(by=by), 'n': 0})
    return voices, slots, fills, lines


# The request line: a caller asks for a piece or song by name, or for anything by an artist (the Brinelight songs
# are also asked for by what they are about, in the script: c.req.brine.<id>).
CALLERS = ['caller1', 'caller2', 'caller3', 'caller4', 'caller5', 'caller6', 'caller7', 'caller8', 'caller9',
           'caller10', 'caller11', 'caller12', 'caller13', 'caller14', 'caller15',
           'caller16', 'caller17', 'caller18', 'caller19', 'caller20', 'caller21']
# The cast grows with the songs, which the user asked for: a batch of songs brings callers of its own, who ask for
# those songs and their artists, so the callers there were get nothing more to say and none of their lines moves.
# Each wave is its callers and the songs that came with them; the first has every song no later wave names. For
# the next batch, add callers at the end of CALLERS (and of CALLERS in 15-talk.js) and a wave here.
WAVES = [(CALLERS[:15], None),
         (CALLERS[15:21], {'reggae/speaker-in-the-door', 'reggae/one-more-job', 'reggae/mended-by-morning', 'reggae/this-one-goes-out',   # 2026-12-02
                           'reggae/one-in-thirty', 'reggae/ten-dollars-each-way', 'reggae/the-road-will-dry', 'reggae/one-boat-regatta',
                           'reggae/theme-from-harbour-patrol', 'rock/i-park', 'rock/searchlight-saga', 'rock/room-for-the-bins',
                           'rock/she-laughs-on-four', 'rock/two-knocks-back', 'rock/the-quarry-sings-flat', 'rock/fare-for-a-chair',
                           'rock/purple-on-the-wheel', 'rock/fifth-time-past'})]
ASK_SONG = ["Hi, Hal. Could you play {title}, by {by}?", "Hello? Oh, I'm on! Can you play {title}? It's by {by}.",
            "Hi. I'd love to hear {title}, by {by}. If that's all right."]
ASK_BY = ["Hi, Hal. Can you play something by {by}?", "Hello! Have you got anything by {by}?",
          "Hi. Could you play me anything by {by}? Anything at all."]
# Hal and Rosa's own song: Hal does not say "by Hal and Rosa" of himself, and the callers ask him for his own song
# (15-talk.js answers with req.own, HOSTS_BY there)
HOSTS_BY = 'Hal and Rosa'
OWN = {'in': "[a little shy] Here's {title}. [proudly] That's Rosa and me.",
       'out': "[pleased] That was {title}. Rosa and me. [modestly] She did the hard part.",
       'song': ["Hi, Hal! Can you play {title}? The song you made with Rosa?", "Hello! Could you play {title}? You know. Yours."],
       'by': ["Hi, Hal. Could you play one of your own songs? You and Rosa?", "Hi! Could you play the song you and Rosa sang? I'd love to hear it again."]}


def hashed(key, options):
    """One of the options, always the same one for the same key."""
    return options[int(hashlib.sha1(key.encode()).hexdigest(), 16) % len(options)]


def wave(keys):
    """The callers who ask for these songs (one song, or all the songs of an artist): those of the latest wave that
    has every one of them, so an artist with an older song stays with the callers who ask for them already."""
    for callers, mine in reversed(WAVES):
        if mine is None or all(k in mine for k in keys):
            return callers


def askers(key, pool):
    """The two callers of the pool who ask for a song or an artist, for variety: the first by a hash of the key, the second another."""
    i = pool.index(hashed(key, pool))
    j = (i + 1 + int(hashlib.sha1(('2 ' + key).encode()).hexdigest(), 16) % (len(pool) - 1)) % len(pool)
    return pool[i], pool[j]


def asks(key, options):
    """The words of the two askers: two different wordings."""
    first = hashed('ask ' + key, options)
    return first, hashed('ask2 ' + key, [o for o in options if o != first])


DIRECTION = re.compile(r'\[[^\]]*\](?!\()|</?[a-z]+>')   # [sighs], [annoyed], <whisper>; not misaki's [Word](/phonemes/)
DRAMA = CACHE / 'drama'
REFS = ROOT / 'talk' / 'refs'
DRAMA_SETTINGS = {'temperature': 1.0, 'top_p': 1.0, 'top_k': 0}


def spoken(text):
    """The words of a line without its directions, for Kokoro and for checking what a take says."""
    t = re.sub(r'\s+', ' ', DIRECTION.sub(' ', text)).strip()
    return re.sub(r' ([.,!?;:])', r'\1', t)


def has_slot(text):
    return bool(re.search(r'\{\w+\}', text))


def drama_text(voice, text):
    """What Drama 3 is given: the voice's direction in front, misaki's [Word](/phonemes/) as the word."""
    t = re.sub(r'\[([^\]]+)\]\(/[^)]*/\)', r'\1', text)
    return (voice['drama'] + ' ' + t).strip() if voice.get('drama') else t


def drama_refs(name):
    """A voice's reference clips and what each says: talk/refs/NAME.N.flac and NAME.N.txt."""
    out = []
    for f in sorted(REFS.glob(name + '.*.flac')):
        t = f.with_suffix('.txt')
        if not t.exists():
            sys.exit(f'{t} is missing: the transcript of {f.name}')
        out.append((f, t.read_text(encoding='utf-8').strip()))
    if not out:
        sys.exit(f'no reference clip for {name} in talk/refs ({name}.1.flac and {name}.1.txt)')
    return out


def drama_key(name, voice, text):
    """The name of a line's takes in talk/.cache/drama: changes with the text, the direction and the references."""
    refs = [[hashlib.sha1(f.read_bytes()).hexdigest(), t] for f, t in drama_refs(name)]
    return hashlib.sha1(json.dumps([name, drama_text(voice, text), refs, DRAMA_SETTINGS, 1]).encode()).hexdigest()[:16]


def drama_pick(key):
    """The take of a line that passed the checks, or None."""
    f = DRAMA / (key + '.json')
    if not f.exists():
        return None
    st = json.loads(f.read_text())
    return DRAMA / f'{key}.s{st["pick"]}.wav' if st.get('pick') is not None else None


def slug(k):
    return re.sub(r'[^a-z0-9]+', '-', k.lower()).strip('-')


def songs():
    """The pieces and songs of the music stations, as the game lists them."""
    out = []
    for f in ('src/15-scores.js', 'src/15-tracks.js'):
        for m in re.finditer(r'st: "([^"]+)", id: "([^"]+)", title: "([^"]*)", by: "([^"]*)"', (ROOT / f).read_text(encoding='utf-8')):
            out.append({'key': m.group(1) + '/' + m.group(2), 'title': m.group(3), 'by': m.group(4)})
    return out


# ---- Kokoro ---------------------------------------------------------------------
class TTS:
    def __init__(self):
        sys.path.insert(0, str(KOKORO))
        from kokoro_onnx import Kokoro
        from misaki import en, espeak
        self.k = Kokoro(str(KOKORO / 'kokoro-v1.0.onnx'), str(KOKORO / 'voices-v1.0.bin'))
        self.g2p = {gb: en.G2P(trf=False, british=gb, fallback=espeak.EspeakFallback(british=gb)) for gb in (False, True)}

    def render(self, text, voice):
        """Audio, and the sample span of every word: [(char0, char1, s0, s1, s_end_with_space)]."""
        _, toks = self.g2p[voice['gb']](text)
        vocab = self.k.tokenizer.vocab
        ids, owner, words, pos = [], [], [], 0
        for ti, t in enumerate(toks):
            c0 = text.find(t.text, pos)
            if c0 < 0:
                c0 = pos
            pos = c0 + len(t.text)
            words.append([c0, pos, t])
            for part, space in ((t.phonemes or '', False), (t.whitespace or '', True)):
                for ch in part:
                    if ch in vocab:
                        ids.append(vocab[ch])
                        owner.append((ti, space))
        style = self.k._style_for(self.k.voices[voice['kokoro']], len(ids))
        audio, dur = self.k._infer(ids, style, voice['speed'])
        edges = np.concatenate([[0], np.cumsum(dur)]) * HOP   # frame k of the model is samples edges[k]..edges[k+1]
        spans = []
        for ti, (c0, c1, t) in enumerate(words):
            ks = [k for k, (o, _) in enumerate(owner) if o == ti]
            ph = [k for k in ks if not owner[k][1]]
            if not ph:
                spans.append(None)
                continue
            s0, s1 = edges[ph[0] + 1], edges[ph[-1] + 2]
            s2 = edges[ks[-1] + 2]
            spans.append((c0, c1, int(s0), int(s1), int(s2), t.text))
        return np.asarray(audio, dtype=np.float32), spans


def word_range(spans, a, b):
    """The words whose text lies within characters a..b."""
    return [s for s in spans if s and s[0] >= a and s[1] <= b and re.search(r'\w', s[5])]


def zc(x, i, w=120):
    """The zero crossing nearest sample i, within w samples."""
    lo, hi = max(1, i - w), min(len(x) - 1, i + w)
    seg = x[lo:hi]
    z = np.where(np.signbit(seg[:-1]) != np.signbit(seg[1:]))[0]
    return int(lo + z[np.argmin(np.abs(z + lo - i))] + 1) if len(z) else i


def piece(x, s0, s1, head=0, tail=0):
    s0, s1 = zc(x, s0), zc(x, s1)
    y = x[max(0, s0 - head):min(len(x), s1 + tail)].copy()
    f = min(48, len(y) // 4)
    if f:
        ramp = np.linspace(0, 1, f, dtype=np.float32)
        y[:f] *= ramp
        y[-f:] *= ramp[::-1]
    if tail:
        t = min(tail, len(y) // 2)
        y[-t:] *= np.linspace(1, 0, t, dtype=np.float32) ** 2
    return y


TAIL, HEAD = int(0.07 * SR), int(0.02 * SR)


def cut_line(tts, voice, text, slots):
    """Render a line with stand-ins and cut it at the slots: a list of len(slots) + 1 pieces (some may be empty)."""
    text = spoken(text)
    plain, marks, pos = '', [], 0
    for m in re.finditer(r'\{(\w+)\}', text):
        plain += text[pos:m.start()]
        a = len(plain)
        plain += slots[m.group(1)]
        marks.append((a, len(plain)))
        pos = m.end()
    plain += text[pos:]
    x, spans = tts.render(plain, voice)
    allw = [s for s in spans if s and re.search(r'\w', s[5])]
    if not allw:
        sys.exit(f'nothing to say in {text!r}')
    bounds = [allw[0][2]]   # sample edges: start, slot0 start, slot0 end, ..., end
    for a, b in marks:
        w = word_range(spans, a, b)
        if not w:
            sys.exit(f'could not find the slot in {plain!r}')
        bounds += [w[0][2], w[-1][4] if w[-1][4] > w[-1][3] else w[-1][3]]
    bounds.append(allw[-1][3])
    out = []
    for k in range(0, len(bounds), 2):
        s0, s1 = bounds[k], bounds[k + 1]
        first, last = k == 0, k == len(bounds) - 2
        out.append(piece(x, s0, s1, HEAD if first else 0, TAIL if last else 0) if s1 - s0 > HOP // 2 else np.zeros(0, np.float32))
    return out


def cut_fill(tts, voice, carrier, spoken):
    text = carrier.replace('<{}>', '\0').replace('{}', spoken)
    a = text.index('\0')
    text = text.replace('\0', spoken)
    b = a + len(spoken)
    x, spans = tts.render(text, voice)
    w = word_range(spans, a, b)
    if not w:
        sys.exit(f'could not find {spoken!r} in {text!r}')
    final = w[-1][4] <= w[-1][3]   # nothing after it but punctuation: give it the tail of a sentence end
    return piece(x, w[0][2], w[-1][3] if final else w[-1][4], 0, TAIL if final else 0)


# ---- output ---------------------------------------------------------------------
def loudness(clips):
    """Integrated loudness (LUFS) of the clips joined with short gaps, by ffmpeg's ebur128."""
    gap = np.zeros(int(0.2 * SR), np.float32)
    x = np.concatenate([c for cl in clips for c in (cl, gap)])
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:', '-af', 'ebur128', '-f', 'null', '-'],
                       input=x.tobytes(), capture_output=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr.decode())
    return float(m[-1]) if m else -20.0


def click(y, sr):
    """Where the click is: the peak just after the first sample over 0.2. The game does the same (clipOf)."""
    over = np.nonzero(np.abs(y[:int(0.3 * sr)]) > 0.2)[0]
    i = int(over[0]) if len(over) else 0
    return i + int(np.argmax(np.abs(y[i:i + int(0.003 * sr) + 1])))


def limit(x, knee=0.5):
    a = np.abs(x)
    over = a > knee
    y = x.copy()
    y[over] = np.sign(x[over]) * (knee + (0.97 - knee) * np.tanh((a[over] - knee) / (0.97 - knee)))
    return y


def drama_clip(wav):
    """A Drama 3 take as the game gets it: at 24 kHz, the silence at either end cut down to a breath."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(wav), '-f', 'f32le', '-ar', str(SR), '-ac', '1', 'pipe:'],
                       capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).copy()
    w = int(0.01 * SR)
    env = np.sqrt(np.convolve(x * x, np.ones(w) / w, mode='same'))
    on = np.nonzero(env > env.max() * 10 ** (-40 / 20))[0]   # within 40 dB of the loudest
    if not len(on):
        return np.zeros(0, np.float32)
    return piece(x, max(0, on[0] - int(0.03 * SR)), min(len(x) - 1, on[-1] + int(0.05 * SR)), HEAD, TAIL)


def level(clip):
    """The gain that brings one clip to -16 LUFS through the limiter."""
    g = 10 ** ((LUFS - loudness([clip])) / 20)
    for _ in range(2):
        g *= 10 ** ((LUFS - loudness([limit(clip * g)])) / 20)
    return g


def mp3(y):
    lead = np.zeros(int((CLICK_AT + CLICK_GAP) * SR), np.float32)
    c = int(CLICK_AT * SR)
    lead[c - 1:c + 2] = [0.5, 0.95, 0.5]
    x = np.concatenate([lead, y, np.zeros(int(0.03 * SR), np.float32)])
    with tempfile.TemporaryDirectory() as d:   # a file, not a pipe, so the encoder can write its delay into the header
        f = Path(d) / 'c.mp3'
        r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:',
                            '-ar', str(OUT_SR), '-codec:a', 'libmp3lame', '-b:a', KBPS, str(f)], input=x.tobytes(), capture_output=True)
        if r.returncode:
            sys.exit(r.stderr.decode())
        return base64.b64encode(f.read_bytes()).decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', help='render one voice')
    ap.add_argument('--preview', action='store_true')
    ap.add_argument('--kokoro-missing', action='store_true', help='Kokoro for a Drama 3 line that has no take yet (to try a part in the game)')
    args = ap.parse_args()
    voices, slots, fills, lines = parse(SCRIPT)
    ids = {}
    for l in lines:
        key = l['voice'] + '/' + l['id']
        if key in ids:
            sys.exit(f'script.txt:{l["n"]}: {key} again (line {ids[key]})')
        ids[key] = l['n']
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    tts, lacking = None, []
    pclips, unmade = {}, {}   # the clips of each piece, by voice; the pieces with lines that have no take yet
    for name, voice in voices.items():
        if args.only and name != args.only:
            continue
        jobs = [('line', l['id'], l['text']) for l in lines if l['voice'] == name]
        part = {l['id']: l['part'] for l in lines if l['voice'] == name and l.get('part')}
        pieced = {l['id']: l['piece'] for l in lines if l['voice'] == name and l.get('piece')}
        for f in fills:
            if name in f['voices']:
                jobs += [('fill', f['kind'] + ':' + k, (f['carrier'], spoken)) for k, spoken in f['values']]
        for kind, key, what in jobs:   # the fallback, with names cut in, for a browser with no English voice: a pack of its own
            if kind == 'fill' or (kind == 'line' and re.search(r'\{\w+\}', what)):
                part[key] = 'cut'
        clips, fresh, dclips = {}, 0, set()
        for kind, key, what in jobs:
            if voice.get('drama') is not None and kind == 'line' and not has_slot(what):   # a whole line: Drama 3's take
                pick = drama_pick(drama_key(name, voice, what))
                if pick:
                    clips[key] = [drama_clip(pick)]
                    dclips.add(key)
                    continue
                if key in pieced and not args.kokoro_missing:   # a piece waits for all its takes, and holds up nothing else
                    unmade.setdefault(pieced[key], []).append(name + '/' + key)
                    continue
                if not args.kokoro_missing:
                    lacking.append(name + '/' + key)
                    continue
            kv = {k: v for k, v in voice.items() if k != 'drama'}   # Kokoro's renders do not change with the direction
            h = hashlib.sha1(json.dumps([kv, kind, spoken(what) if kind == 'line' else what, slots if kind == 'line' else 0, 3]).encode()).hexdigest()[:16]
            cf = CACHE / f'{h}.npz'
            if cf.exists():
                z = np.load(cf)
                clips[key] = [z[f'p{i}'] for i in range(len(z.files))]
                continue
            if tts is None:
                tts = TTS()
            pieces = cut_line(tts, voice, what, slots) if kind == 'line' else [cut_fill(tts, voice, *what)]
            np.savez(cf, **{f'p{i}': p for i, p in enumerate(pieces)})
            clips[key] = pieces
            fresh += 1
        # to -16 LUFS, the level of the songs, with the peaks rounded off as on a radio voice (a limiter with no
        # memory, so two pieces that meet in a sentence stay at the same level). Kokoro's pieces share one gain;
        # each of Drama 3's takes gets its own, since their levels vary from take to take.
        if lacking and not args.kokoro_missing:
            continue
        every = [p for k, ps in clips.items() if k not in dclips for p in ps if len(p)]
        lu0, gain = (loudness(every), 1.0) if every else (LUFS, 1.0)
        if every:
            gain = 10 ** ((LUFS - lu0) / 20)
            for _ in range(2):
                gain *= 10 ** ((LUFS - loudness([limit(p * gain) for p in every])) / 20)
        with ThreadPoolExecutor(8) as ex:
            dgain = dict(zip(sorted(dclips), ex.map(lambda k: level(clips[k][0]), sorted(dclips))))
        order = sorted(clips)
        flat = [(k, i, p) for k in order for i, p in enumerate(clips[k])]
        with ThreadPoolExecutor(8) as ex:
            enc = list(ex.map(lambda t: mp3(limit(t[2] * dgain.get(t[0], gain))) if len(t[2]) else '', flat))
        lu = lu0
        packs = {}   # file -> its clips: the voice's own, and one for each part (a city)
        for (k, i, p), b in zip(flat, enc):
            if k in pieced:
                pclips.setdefault(pieced[k], {}).setdefault(name, {}).setdefault(k, []).append([round(len(p) / SR, 3), b])
                continue
            packs.setdefault(part.get(k), {}).setdefault(k, []).append([round(len(p) / SR, 3), b])
        packs.setdefault(None, {})   # a voice heard only in pieces still gets its own pack, empty (the game does not load it)
        for old in OUT.glob(f'{name}.*.js'):
            old.unlink()
        for pt, pack in packs.items():
            body = ',\n'.join(json.dumps(k) + ': ' + json.dumps(v, separators=(',', ':')) for k, v in pack.items())
            made = 'Fish Audio Drama 3, and Kokoro ' + voice['kokoro'] + ' for the fallback' if voice.get('drama') is not None else voice['kokoro']
            (OUT / (f'{name}.{pt}.js' if pt else f'{name}.js')).write_text(f'// Bay Talk: the voice "{name}" ({made}), from talk/script.txt by tools/talk.py. Do not edit.\n'
                                                                             f'TALKPACK({json.dumps(name)}, {{\n{body}\n}}{", " + json.dumps(pt) if pt else ""});\n')
        secs = sum(len(p) for ps in clips.values() for p in ps) / SR
        print(f'{name}: {len(order)} clips ({len(dclips)} by Drama 3), {secs:.0f} s, {fresh} rendered now, {lu:.1f} LUFS before a gain of {20 * np.log10(gain):+.1f} dB, '
              f'{(OUT / (name + ".js")).stat().st_size / 1024:.0f} kB' + (f' and {len(packs) - 1} packs of their own' if len(packs) > 1 else ''))
    if not args.only and not lacking:
        write_pieces(pclips, unmade)
    if lacking:
        sys.exit(f'{len(lacking)} lines have no Drama 3 take yet (such as {", ".join(lacking[:3])}): run tools/talk_drama.py, '
                 'or --kokoro-missing to pack Kokoro in their place. Those voices were not written.')
    if args.preview:
        preview(voices, slots, fills, lines)


def write_pieces(pclips, unmade):
    """Each long-form piece into radio/talk/piece.<id>.js, `TALKPIECE(id, {show, steps, secs}, {voice: clips})`, and the
    list of those written into radio/talk/pieces.js, `TALKPIECES([{id, show, secs}])`."""
    for old in OUT.glob('piece.*.js'):
        old.unlink()
    made = []
    for pid, pc in PIECES.items():
        if pid in unmade:
            print(f'piece {pid}: not written, {len(unmade[pid])} of its lines have no take yet (such as {unmade[pid][0]}): run tools/talk_drama.py')
            continue
        clips = pclips.get(pid, {})
        secs = round(sum(c[0] for v in clips.values() for cs in v.values() for c in cs) + 0.4 * len(pc['steps']))
        info = {'show': pc['show'], 'steps': pc['steps'], 'secs': secs, 'needs': pc['needs']}
        body = ',\n'.join(json.dumps(v) + ': {\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(c, separators=(',', ':')) for k, c in sorted(cs.items())) + '\n}' for v, cs in sorted(clips.items()))
        f = OUT / f'piece.{pid}.js'
        f.write_text(f'// Bay Talk: the piece "{pid}" (Fish Audio Drama 3), from talk/script.txt by tools/talk.py. Do not edit.\n'
                     f'TALKPIECE({json.dumps(pid)}, {json.dumps(info, separators=(",", ":"))}, {{\n{body}\n}});\n')
        made.append({'id': pid, 'show': pc['show'], 'secs': secs, 'needs': pc['needs']})
        print(f'piece {pid}: {pc["show"]}, {secs // 60}:{secs % 60:02d}, {f.stat().st_size / 1024:.0f} kB')
    (OUT / 'pieces.js').write_text('// Bay Talk: the long-form pieces, from talk/script.txt by tools/talk.py. Do not edit.\n'
                                   'TALKPIECES(' + json.dumps(made, separators=(',', ':')) + ');\n')


def preview(voices, slots, fills, lines):
    """A few lines with fillers, joined as the game joins them, for listening outside the game."""
    want = [l.strip() for l in (ROOT / 'talk' / 'preview.txt').read_text().splitlines() if l.strip() and not l.startswith('#')] if (ROOT / 'talk' / 'preview.txt').exists() else []
    out, gap = [], np.zeros(int(0.45 * SR), np.float32)
    for w in want:   # voice/line-id key key ... (a key per slot, each key one or more filler keys joined by +)
        p = w.split()
        voice, lid, fill_keys = p[0].split('/')[0], p[0].split('/', 1)[1], p[1:]
        src = (OUT / f'{voice}.js').read_text()
        pack = json.loads('{' + src.split('{', 1)[1].rsplit('}', 1)[0] + '}')

        def dec(b):
            r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', 'pipe:', '-f', 'f32le', '-ar', str(SR), '-ac', '1', 'pipe:'], input=base64.b64decode(b), capture_output=True)
            y = np.frombuffer(r.stdout, np.float32)
            return y[click(y, SR) + int(CLICK_GAP * SR):]

        def clip(key, i=0):
            d, b = pack[key][i]
            return dec(b)[:int(d * SR)] if b else np.zeros(0, np.float32)
        frags = len(pack[lid])
        for i in range(frags):
            out.append(clip(lid, i))
            if i < len(fill_keys):
                for fk in fill_keys[i].split('+'):
                    out.append(clip(fk))
        out.append(gap)
    if out:
        x = np.concatenate(out)
        dest = ROOT / 'talk' / 'preview.mp3'
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:',
                        '-af', 'highpass=f=90,lowpass=f=6500', '-codec:a', 'libmp3lame', '-q:a', '3', str(dest)], input=x.tobytes(), check=True)
        print(f'{dest}: {len(x) / SR:.1f} s')


if __name__ == '__main__':
    main()
