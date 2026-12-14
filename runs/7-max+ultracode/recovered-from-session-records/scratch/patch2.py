import sys
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        if a not in s: sys.exit("missing in %s: %s" % (p, a[:80]))
        s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(s)

P = "mv/src/scenes/s08_kings_parts.js"
s = open(P, encoding="utf-8").read()
a = s.index("  // tipped off by the bow: a fall, one hop, and flat on the King's head")
b = s.index("// ---- the Queens, and the six they turn into")
new = '''  // tipped off by the bow: one tumbling arc down to its owner, landing flat on the fallen King's printed head
  const dt = t - CROWN_OFF, p = clamp(dt / OFF_FALL), e = smooth(span(p, 0.45, 1));
  const home = [K.head[0], K.flatY + 0.014 + kingHop(K, t), K.head[1]];
  const after = dt - OFF_FALL, settle = after > 0 ? 0.3 * Math.abs(ring(after, 7, 0.045)) : 0;
  return {
    pos: [lerp(sitOff.x, home[0], p), lerp(sitOff.y, home[1], p * p) + 0.34 * Math.sin(Math.PI * p) * (1 - p) + 0.08 * settle, lerp(sitOff.z, home[2], p)],
    rot: [-Math.PI / 2 * e + settle, K.yaw * e, lerp(sitOff.rot, -TAU, ease.outQuad(p))], scale: lerp(ON_HEAD, CROWN_ON_CARD, e) * (1 + 0.5 * Math.sin(Math.PI * p)), sy: 1,
  };
}

'''
s = s[:a] + new + s[b:]
open(P, "w", encoding="utf-8", newline="\n").write(s)
patch(P, [
  ("export const CROWN_OFF = B8 + 2.72;  // 28.32 his bow tips it off again", "export const CROWN_OFF = B8 + 2.76;  // 28.36 his bow tips it off again"),
  ("const OFF_FALL = 0.4, OFF_HOP = 0.28;                             // it is home at 29.0, on a sixteenth\nexport const CROWN_HOME = CROWN_OFF + OFF_FALL + OFF_HOP;",
   "const OFF_FALL = 0.36;                                            // it is home at 28.72, before the cut\nexport const CROWN_HOME = CROWN_OFF + OFF_FALL;"),
])
S = "mv/src/scenes/s08_kings.js"
patch(S, [
  ('''    } else if (t < QUEENS) {               // B2 punch in on the same axis: the boy in a King's crown, and his twin a sixteenth behind
      const u = span(t, CATCH, QUEENS);
      cam.pos = [dx * 0.6 + lerp(0.25, -0.1, u), lerp(2.25, 2.1, u) + dy, lerp(7.5, 7.1, u)]; cam.look = [0, 0.82, 0]; cam.aperture = 0.035;
      focusY = 1.4;
    } else if (t < SIX) {                  // C  low angle: the Queens over their Kings, the crowns overhead
      const u = span(t, QUEENS, SIX);''',
   '''    } else if (t < B9) {                   // B2 punch in on the same axis: the boy in a King's crown, his twin a sixteenth behind;
      const u = span(t, CATCH, QUEENS), v = ease.inOutCubic(span(t, QUEENS, B9));    // it eases back as the Queens walk up behind him
      cam.pos = [dx * 0.6 + lerp(0.25, -0.1, u), 2.6 + dy + 0.1 * v, lerp(7.7, 7.35, u) + 0.75 * v]; cam.look = [0, 0.95 + 0.12 * v, 0]; cam.aperture = 0.035;
      focusY = 1.4;
    } else if (t < SIX) {                  // C  low angle: the Queens over their Kings, the crowns overhead
      const u = span(t, B9, SIX);'''),
  ("//     28.4  \"queens\": he bows, the crown falls off and rolls back to its King; the four Queens step out of the wall",
   "//     28.4  \"queens\": he bows, the crown falls off and tumbles back onto its King; the four Queens walk out of the wall behind him"),
  ("//     28.8  frontal wide: four Queens stand behind the fallen Kings, a crown hovering over each",
   "//     28.8  cut to a low frontal wide: four Queens stand behind the fallen Kings, a crown hovering over each"),
  ("L.gain = 1.1 + 0.9 * imp(tt - CATCH, 0.07) + 0.6 * imp(tt - CROWN_HOME, 0.07);", "L.gain = 1.1 + 0.35 * imp(tt - CATCH, 0.07) + 0.3 * imp(tt - CROWN_HOME, 0.07);"),
])
print("ok")
