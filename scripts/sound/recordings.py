"""Cuts the field recordings of thunder and rain for the museum: public/sound/storm/<name>.mp3, as src/stone/sound/recordings.json lists them.
  python scripts/sound/recordings.py <folder> [name ...]      <folder>/<number of the Freesound recording, or nps-Thunder>/clip.mp3; needs numpy, scipy, imageio-ffmpeg
Each is cut out, its end faded, its lowest rumble lowered a little where `low` says so (a small loudspeaker cannot give it and it would use up the room there is), and set to a peak of 0.9: nothing
is pressed together. How loud its loudest second then is goes back into the list as `loud` (LUFS, ITU-R BS.1770), for the mix; `v` changes with the file."""
import hashlib, json, os, re, subprocess, sys
import imageio_ffmpeg
import numpy as np
from scipy.signal import butter, lfilter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '../..'); LIST = os.path.join(ROOT, 'src/stone/sound/recordings.json'); OUT = os.path.join(ROOT, 'public/sound/storm'); FF = imageio_ffmpeg.get_ffmpeg_exe(); R = 44100
KIND = {'near': ('2', '160k', 44100), 'middle': ('2', '160k', 44100), 'far': ('2', '112k', 44100), 'rain-stone': ('2', '144k', 44100), 'rain-eaves': ('1', '96k', 44100), 'rain-within': ('2', '112k', 44100)}
def shelf(x, f, g, high):  # RBJ, slope 1
    A = 10 ** (g / 40); w = 2 * np.pi * f / R; c = np.cos(w); s = np.sin(w) / 2 * np.sqrt(2); k = 2 * np.sqrt(A) * s; h = 1 if high else -1
    b = [A * ((A + 1) + h * (A - 1) * c + k), -h * 2 * A * ((A - 1) + h * (A + 1) * c), A * ((A + 1) + h * (A - 1) * c - k)]; a = [(A + 1) - h * (A - 1) * c + k, h * 2 * ((A - 1) - h * (A + 1) * c), (A + 1) - h * (A - 1) * c - k]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
def loudest(x):  # the loudest second
    y = sosfilt(butter(2, 38, 'high', fs=R, output='sos'), shelf(x, 1500, 4, True), axis=0); e = (y ** 2).sum(1); n = R; c = np.concatenate([[0], np.cumsum(e)]); return -0.691 + 10 * np.log10(((c[n::R // 20] - c[:-n:R // 20][:len(c[n::R // 20])]) / n).max() + 1e-12)
if __name__ == '__main__':
    src, only = sys.argv[1], sys.argv[2:]; table = json.load(open(LIST, encoding='utf8')); os.makedirs(OUT, exist_ok=True); total = 0
    for name, q in table.items():
        f = os.path.join(OUT, name + '.mp3')
        if not only or name in only:
            n = re.search(r'/(\d+)/$', q['url']); raw = subprocess.run([FF, '-v', 'error', '-i', os.path.join(src, n.group(1) if n else 'nps-Thunder', 'clip.mp3'), '-f', 'f32le', '-ac', '2', '-ar', str(R), '-'], capture_output=True).stdout
            x = np.frombuffer(raw, '<f4').reshape(-1, 2)[int(q['from'] * R):int((q['from'] + q['long']) * R)].astype(float); rain = name.startswith('rain')
            x = sosfilt(butter(2, 90 if rain else 28, 'high', fs=R, output='sos'), x, axis=0)
            if q['low']: x = shelf(x, 110, q['low'], False)
            if not rain: a = int(R * (.6 if name[0] == 'f' else .01)); z = int(R * q['long'] * .33); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-z:] *= (np.cos(np.linspace(0, np.pi, z))[:, None] + 1) / 2
            x *= .9 / abs(x).max(); q['loud'] = round(float(loudest(x)), 1); ch, rate, hz = KIND[name if rain else name.split('-')[0]]
            subprocess.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(R), '-i', '-', '-map_metadata', '-1', '-ac', ch, '-ar', str(hz), '-b:a', rate, f], input=x.astype('<f4').tobytes(), check=True); q['v'] = hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
            print(name.ljust(12), f"{os.path.getsize(f) / 1000:5.0f} KB  loudest second {q['loud']:6.1f} LUFS", flush=True)
        total += os.path.getsize(f) if os.path.exists(f) else 0
    open(LIST, 'w', encoding='utf8', newline='\n').write('{\n' + ',\n'.join('  ' + json.dumps(k) + ': { ' + json.dumps(v, ensure_ascii=False)[1:-1] + ' }' for k, v in table.items()) + '\n}\n'); print(f'{total / 1e6:.2f} MB together')
