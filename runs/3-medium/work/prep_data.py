"""Builds work/page/data.js from the song analysis (passage clock, seconds)."""
import json
OFF = 25057
END = 79.25
r = json.load(open('song/report.json', encoding='utf8'))
e = json.load(open('song/envelopes.json', encoding='utf8'))
T = lambda us: round((us - OFF) / 1e6, 3)
obs = r['observations']
hits = {'kick': [], 'snare_or_clap': [], 'hihat_or_cymbal': []}
for o in obs:
    if o['name'] == 'drum_hit' and T(o['time_us']) < END:
        hits[o['value']['class']].append([T(o['time_us']), o['value']['strength']])
words = [[T(o['start_us']), T(o['end_us']), o['value']['text']] for o in obs
         if o['name'] == 'lyric_word' and T(o['start_us']) < END]
n = int(END * 100)
# envelopes start at the analysis clock start (25,057 us) = passage time 0
env = {k: [round(float(x), 3) for x in v[:n]] for k, v in e['series'].items()}
out = {'kick': hits['kick'], 'snare': hits['snare_or_clap'], 'hat': hits['hihat_or_cymbal'],
       'words': words, 'env': env}
open('work/page/data.js', 'w', encoding='utf8').write('export const DATA = ' + json.dumps(out) + ';\n')
print({k: len(v) for k, v in hits.items()}, len(words), list(env.keys()), n)
print('snares', hits['snare_or_clap'])
