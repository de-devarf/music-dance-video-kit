import sys
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        if a not in s: sys.exit("missing in %s: %s" % (p, a[:80]))
        s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(s)
S = "mv/src/scenes/s08_kings.js"
patch(S, [
  ('''    } else {                               // D  wide and a little high: six in a row; after the deal it closes in on the Jack alone
      const u = span(t, SIX, T1), v = ease.inOutCubic(span(t, DEAL + 0.05, T1 + 0.25));
      cam.pos = [dx, lerp(3.0, 2.5, v) + dy, lerp(12.7, 12.1, u) - 2.3 * v]; cam.look = [0, lerp(1.45, 1.3, v), 0]; cam.aperture = 0.06;
    }''',
   '''    } else {                               // D  wide and a little high: six in a row; the deal sucks the camera in to the Jack alone
      const u = span(t, SIX, T1), v = ease.outCubic(span(t, DEAL, DEAL + 0.6));
      cam.pos = [dx, lerp(3.0, 2.0, v) + dy, lerp(12.7, 12.1, u) - 3.3 * v]; cam.look = [0, lerp(1.45, 1.25, v), 0]; cam.aperture = 0.06;
    }'''),
])
print("ok")
