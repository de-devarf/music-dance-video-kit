import subprocess, numpy as np
def pcm(path):
    raw = subprocess.run(['ffmpeg','-v','error','-i',path,'-vn','-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
a = pcm('song/passage.mp3'); b = pcm('final/music-video.mp4')
print('samples song', len(a), len(a)/44100, 'video audio', len(b), len(b)/44100)
# lag by cross-correlation on a decimated envelope-free signal (first 30 s and the last 20 s)
def lag(x, y, maxlag=4410):
    n = min(len(x), len(y)); x = x[:n]; y = y[:n]
    best = max(range(-maxlag, maxlag+1, 1), key=lambda k: float(np.dot(x[max(0,k):n+min(0,k)], y[max(0,-k):n-max(0,k)])) ) if False else None
    f = np.fft.rfft(x, 2*n) * np.conj(np.fft.rfft(y, 2*n)); c = np.fft.irfft(f)
    k = int(np.argmax(np.concatenate([c[-maxlag:], c[:maxlag+1]]))) - maxlag
    return k
k1 = lag(a[:44100*30], b[:44100*30]); k2 = lag(a[-44100*20:], b[len(a)-44100*20:len(a)] if len(b) >= len(a) else b[-44100*20:])
print('lag start (samples):', k1, 'ms', k1/44.1, '| lag end:', k2, 'ms', k2/44.1)
n = min(len(a), len(b)); d = a[:n]-b[:n]
print('rms song', float(np.sqrt(np.mean(a**2))), 'rms diff', float(np.sqrt(np.mean(d**2))), 'corr', float(np.corrcoef(a[:n], b[:n])[0,1]))
# picture: mean brightness per frame around the shatter (flash keyed to 54.40 s) and the two glass hits
import cv2
cap = cv2.VideoCapture('final/music-video.mp4'); print('frames', int(cap.get(cv2.CAP_PROP_FRAME_COUNT)), 'fps', cap.get(cv2.CAP_PROP_FPS))
for t0 in (11.18, 11.98, 54.40):
    f0 = int(t0*30) - 4; cap.set(cv2.CAP_PROP_POS_FRAMES, f0); row = []
    for i in range(9):
        ok, fr = cap.read(); row.append((f0+i, round((f0+i)/30,3), round(float(fr.mean()),1)))
    print(t0, row)
cap.set(cv2.CAP_PROP_POS_FRAMES, int(cap.get(cv2.CAP_PROP_FRAME_COUNT))-1); ok, fr = cap.read(); print('last frame readable', ok, float(fr.mean()) if ok else None)
