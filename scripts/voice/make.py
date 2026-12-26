"""Makes the recordings of the "Listen" buttons (words and task texts): public/audio/<id>.mp3.

Everything runs on this computer, nothing is sent anywhere:
    python3 -m venv .voice && .voice/bin/pip install "piper-tts>=1.9.0"
    .voice/bin/python -m piper_tts.download_voices --download-dir .voice lt_LT-reginute1-medium   (~65 MB)
    node scripts/voice/list.mjs | .voice/bin/python scripts/voice/make.py            only missing words
    node scripts/voice/list.mjs | .voice/bin/python scripts/voice/make.py plotis     these words again
Needs ffmpeg. The voice takes the stress from its own dictionary; words missing there, or wrong there, are in
stress.json, written with the usual Lithuanian marks (plõtis, téisė, trùpmena).
"""
import json
import re
import subprocess
import sys
import tempfile
import unicodedata
import wave
from pathlib import Path

from piper_tts import PiperVoice, SynthesisConfig, phonemize_lithuanian

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "audio"
VOICE = next((ROOT / ".voice").glob("*.onnx"))
MARKS = {"\u0300": "ˋ", "\u0301": "ˈ", "\u0303": "ˌ"}
VOWELS = "aąeęėiįyouųū"


def entry(marked: str):
    """ "plõtis" -> (0, mark): the number of the stressed vowel group and the voice's sign for the accent."""
    plain, at, mark = "", None, None
    for ch in unicodedata.normalize("NFD", marked):
        if ch in MARKS:
            at, mark = len(unicodedata.normalize("NFC", plain)) - 1, MARKS[ch]
        else:
            plain += ch
    groups = [m.span() for m in re.finditer(f"[{VOWELS}]+", unicodedata.normalize("NFC", plain))]
    # A mark on l, m, n, r belongs to the vowel before it.
    return next(n for n, (a, b) in enumerate(groups) if a <= at <= b), mark


stress = {w: entry(m) for w, m in json.loads((Path(__file__).parent / "stress.json").read_text("utf8")).items()}
load = phonemize_lithuanian.load_dictionary
phonemize_lithuanian.load_dictionary = lambda path: {**load(path), **stress}

voice = PiperVoice.load(str(VOICE))
# Slower than the default: a learner listens, not a native speaker. The voice clips when normalized by Piper.
config = SynthesisConfig(length_scale=1.3, normalize_audio=False)
again = {w.lower() for w in sys.argv[1:]}
OUT.mkdir(parents=True, exist_ok=True)
items = json.load(sys.stdin)
made = 0
for item in items:
    target = OUT / f"{item['id']}.mp3"
    if target.exists() and not again & set(re.findall(r"\w+", item["text"].lower())):
        continue
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            voice.synthesize_wav(item["text"], w, syn_config=config)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-codec:a", "libmp3lame", "-b:a", "32k",
                        "-map_metadata", "-1", str(target)], check=True, stdin=subprocess.DEVNULL)
    made += 1
gone = [f for f in OUT.glob("*.mp3") if f.stem not in {i["id"] for i in items}]
for f in gone:
    f.unlink()
print(f"{made} made, {len(gone)} removed, {len(items)} words in all")
