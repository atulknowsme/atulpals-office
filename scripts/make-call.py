"""Makes the two recordings of the phone call, public/sound/call-en.mp3 and call-hi.mp3.

The voices are invented. Kokoro (Apache 2.0) speaks a short sample of each caller, and Chatterbox
Multilingual (MIT) acts the lines in that voice. Whisper then listens to every take, and the clearest is kept.

Needs Python 3.11 with: chatterbox-tts kokoro-onnx soundfile scipy faster-whisper
Usage: python make-call.py <work folder with kokoro/ models> [takes]    Run it again after changing the call's wording.
"""
import difflib, json, sys, unicodedata
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

ROOT, WORK, TAKES = Path(__file__).resolve().parent.parent, Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 3
OUT = WORK / 'takes'; OUT.mkdir(parents=True, exist_ok=True)
SR = 24000
# Atul: calm and dry, a little tired. The second caller: a woman, hushed and in a hurry.
SAMPLE = {'first': ('hm_omega', 'सुनिए, आज रात बारिश रुकने वाली नहीं है। मैं खिड़की के पास खड़ा शहर को देख रहा हूँ, और हर रोशनी के पीछे एक कहानी छिपी है।'),
          'second': ('hf_beta', 'ध्यान से सुनो, मेरे पास ज़्यादा वक़्त नहीं है। कोई मेरा पीछा कर रहा है! दरवाज़ा बंद रखना, और किसी को मत बताना कि मैंने फ़ोन किया था।')}
MOOD = {'first': dict(exaggeration=.6, cfg_weight=.35, temperature=.75), 'second': dict(exaggeration=.95, cfg_weight=.3, temperature=.85)}
GAP = {'first': .38, 'second': .22}
# How words are spelled for the voice. The first a of Atul is the u of "cup", and Pal rhymes with "doll".
SAY = {'en': {'Atul Pal': 'Uttul Paal', 'Vue': 'View'}, 'hi': {'React': 'रिएक्ट', 'Vue': 'व्यू', 'Node': 'नोड'}}


def lines():
    for lang, name, role in (('en', 'Atul Pal', 'software developer'), ('hi', 'अतुल पाल', 'सॉफ़्टवेयर डेवलपर')):
        phone = json.loads((ROOT / f'src/locales/{lang}.json').read_text('utf8'))['phone']
        for who in ('first', 'second'):
            for i, text in enumerate(phone[who]):
                text = text.replace('{{name}}', name).replace('{{role}}', role)
                for a, b in SAY[lang].items(): text = text.replace(a, b)
                yield lang, who, i, text


def plain(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c)[0] in 'LM' and c != '\u093c')


def record():
    missing = [(l, w, i, t, n) for l, w, i, t in lines() for n in range(TAKES) if not (OUT / f'{l}-{w}-{i}-{n}.wav').exists()]
    if not missing: return
    from kokoro_onnx import Kokoro
    k = Kokoro(str(WORK / 'kokoro/kokoro-v1.0.onnx'), str(WORK / 'kokoro/voices-v1.0.bin'))
    for who, (voice, text) in SAMPLE.items(): a, sr = k.create(text, voice=voice, speed=1.0, lang='hi'); sf.write(OUT / f'sample-{who}.wav', a, sr)
    del k
    import torch
    load = torch.load; torch.load = lambda *x, **y: load(*x, **{'map_location': 'cpu', **y})  # its files were saved on a graphics card
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    m = ChatterboxMultilingualTTS.from_pretrained(torch.device('cpu')); now = None
    for lang, who, i, text, n in sorted(missing, key=lambda x: (x[4], x[1])):
        if now != who: m.prepare_conditionals(str(OUT / f'sample-{who}.wav'), exaggeration=MOOD[who]['exaggeration']); now = who
        torch.manual_seed(1000 * n + 10 * i + 7); w = m.generate(text, language_id=lang, **MOOD[who]).squeeze(0).numpy()
        sf.write(OUT / f'{lang}-{who}-{i}-{n}.wav', w, m.sr); print('recorded', lang, who, i, n, round(len(w) / m.sr, 1), 's', flush=True)


def trimmed(a):
    loud = np.flatnonzero(np.abs(a) > .02 * np.abs(a).max()); return a[max(0, loud[0] - 900):loud[-1] + 2200]


def choose():
    """The take that is heard most like its text, and that is not strangely long or short."""
    from faster_whisper import WhisperModel
    w = WhisperModel('small', device='cpu', compute_type='int8'); best = {}
    for lang, who, i, text in lines():
        takes = []
        for f in sorted(OUT.glob(f'{lang}-{who}-{i}-?.wav')):
            a, _ = sf.read(f); a = trimmed(a); got = ' '.join(s.text for s in w.transcribe(resample_poly(a, 2, 3).astype('float32'), language=lang)[0])
            pace = len(plain(text)) / (len(a) / SR); score = difflib.SequenceMatcher(None, plain(text), plain(got)).ratio() - (.3 if not 6 < pace < 24 else 0)
            takes.append((score, f.name, a, got.strip()))
        takes.sort(key=lambda x: -x[0]); best[lang, who, i] = takes[0][2]; print(f'{takes[0][0]:.2f} {takes[0][1]} {len(takes[0][2]) / SR:.1f}s | {takes[0][3]} | others', [round(t[0], 2) for t in takes[1:]], flush=True)
    return best


def telephone(a, rng):
    a = sosfilt(butter(4, [260, 3700], 'band', fs=SR, output='sos'), a); a = np.tanh(2.2 * a / (np.abs(a).max() + 1e-9)) * .62
    return a + sosfilt(butter(2, [300, 3000], 'band', fs=SR, output='sos'), rng.normal(0, .011, len(a)))


def mix(best):
    rng = np.random.default_rng(7); quiet = lambda s: np.zeros(int(s * SR)); t = lambda s: np.arange(int(s * SR)) / SR
    click = rng.normal(0, .5, int(.03 * SR)) * np.exp(-np.linspace(0, 9, int(.03 * SR))); beep = .16 * np.sin(2 * np.pi * 440 * t(.24)) * np.minimum(1, np.minimum(t(.24), .24 - t(.24)) * 60)
    for lang in ('en', 'hi'):
        parts = [click, quiet(.55)]
        for who in ('first', 'second'):
            for i in range(sum(k[:2] == (lang, who) for k in best)): a = best[lang, who, i]; parts += [a / np.sqrt(np.mean(a ** 2)) * .1, quiet(GAP[who])]
            if who == 'first': parts += [quiet(.25), click * .8, quiet(.9), click * .5, quiet(.3)]
        parts += [click, quiet(.35), beep, quiet(.24), beep, quiet(.3)]
        a = telephone(np.concatenate(parts), rng); f = ROOT / f'public/sound/call-{lang}.mp3'; sf.write(f, a, SR, format='MP3', bitrate_mode='CONSTANT', compression_level=.75); print(f.name, round(len(a) / SR, 1), 's', f.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); record(); mix(choose())
