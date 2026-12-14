// ---------------------------------------------------------------------------------------------------------
/**
 * The gap lettering of this scene: the same look as the room's own (LatoBlk, painted in ink: silver in the cold
 * world, nothing in the warm one, shown only where the cold look is drawn), but on a sheet that the scene places
 * itself, one composition per gap. The words of a phrase keep their places: a word cuts in where it will stand.
 *   const slots = T.paint(words, n, size, holes)   words = the whole phrase, n = how many are up,
 *       holes = { k: extra space (units) after word k }  ->  [{ x0, x1 }] of every word, in sheet units
 *   T.hole(k) -> sheet x of the middle of the space after word k
 */
export const TYPE = { w: 13, h: 3.2 };
export function makeType(stage) {
  const L = new Layer(stage, { w: TYPE.w, h: TYPE.h, pxW: 3120, pxH: 768, maxPx: 3120, mode: "alpha", lit: 0, foil: 0 });
  L.show("twin");
  let key = "", slots = [];
  L.paint = (words, n, size = 1.5, holes = {}) => {
    const k = [words.join(" "), n, size, JSON.stringify(holes)].join("|");
    if (k === key) return slots;
    key = k;
    L.draw((g) => {
      const measure = (sz) => {
        g.save(); g.scale(1, -1); g.font = `900 ${sz}px "LatoBlk"`; g.letterSpacing = `${sz * 0.07}px`;
        const sp = g.measureText(" ").width, ws = words.map((w) => g.measureText(w).width - sz * 0.07);
        g.restore();
        let total = 0;
        ws.forEach((w, i) => { total += w + (i < ws.length - 1 ? sp + (holes[i] || 0) : 0); });
        return { sp, ws, total };
      };
      let m = measure(size);
      if (m.total > TYPE.w - 0.5) { size *= (TYPE.w - 0.5) / m.total; m = measure(size); }
      let x = -m.total / 2;
      slots = m.ws.map((w, i) => { const o = { x0: x, x1: x + w }; x += w + m.sp + (holes[i] || 0); return o; });
      for (let i = 0; i < n && i < words.length; i++)
        L.text(words[i], slots[i].x0, -size * 0.03, size, { font: "LatoBlk", weight: 900, color: PAL.ink, spacing: size * 0.07, align: "left" });
    });
    return slots;
  };
  L.hole = (k) => (slots[k] && slots[k + 1] ? (slots[k].x1 + slots[k + 1].x0) / 2 : 0);
  return L;
}

// ---------------------------------------------------------------------------------------------------------
/** When the flip wave that turns the deck to its backs reaches column `col` (seconds). */
export const T_BACKS = at(19, 2.5);                       // 62.8
export const T_SHUT = at(20, 3.5);                        // 66.8: every eye shuts, the deck bows
export const backsAt = (col) => T_BACKS + col * (2 / 30);

/**
 * The deck's own dance, on top of deck.base(t). Call after deck.base(). `head` = [x, y] of the Jack's head (the
 * 56 eyes follow it once the deck shows its backs); `cam` = the camera position (the cards hang edge-on to it in
 * the gap). Returns nothing; writes position / rotation of every card.
 * The backs are the reveal of 62.8: until then no move may show them, so the cards never turn further than
 * edge-on and always INWARD (faces toward centre stage), and come back the same way.
 *
 *  - 54.4: the landing of the pivot throws the whole wall into the air, column after column outward. The jump
 *    starts on the kick: on the kick's own frame every card is still at rest (and sharp)
 *  - "mirror, mirror" (+0.0 / +0.4 of bars 17 and 19): the two blocks lean in, then out
 *  - take-off snare (+0.8): column after column the cards turn edge-on to the camera and rise with him; they
 *    hang in the gap as slits, and swing back flat, slamming, on the landing kick (+1.4)
 *  - ticks +1.6 / +1.8: the even rows hop, then the odd rows; tick +3.0: a shimmy
 *  - snare +2.4: a wave, column after column 2 frames apart: each card swings to face centre stage and snaps back
 *  - bar 17 "rise" / "fall": the wall rises on +2.8 and drops on +3.0
 *  - bar 18 running: neighbouring columns bob in opposition on the four sixteenths
 *  - 62.8: a flip wave turns the deck to its backs: 56 eyes, and they turn to follow his head
 *  - 66.8: every card bows its head and drops a little, in one move (the eyes shut: see makeLids)
 */
export function deckDance(t, deck, head, cam = [0, 1.2, 9]) {
  const bar = barOf(t), x = t - bar * BAR, lp = leap(t);
  for (let i = 0; i < 56; i++) {
    const c = deck.cards[i], s = deck.slots[i], g = c.group, col = s.col, row = s.row;
    let spin = 0, yaw = 0, rz = 0, rx = 0, dy = 0, dz = 0;      // spin: about the vertical axis, mirrored left / right
    const backs = ease.outBack(span(t, backsAt(col), backsAt(col) + 0.26), 1.1);          // 0 faces .. 1 backs

    // --- the landing of the pivot (launched when the shutter of the kick's frame has closed)
    {
      const t0 = B17 + 1 / 60 + col * 0.022;
      const h = hop((t - t0) / 0.4), h2 = hop((t - t0 - 0.4) / 0.2);
      dy += 0.62 * h + 0.12 * h2;
      rx += -0.5 * h * (0.6 + 0.4 * hash(i, 4));
      rz += s.side * 0.22 * h * (hash(i, 5) - 0.3);
      dz += 0.5 * h;
    }
    // --- "mirror, mirror": the two blocks lean in (bar 19 only: bar 17 opens with the landing), then out
    if (bar === 17 || bar === 19) {
      const a = bar === 19 ? ease.outBack(span(x, 0, 0.09), 2) : 0;
      const b = ease.outBack(span(x, 0.32, 0.41), 2), e = ease.inOutCubic(span(x, 0.62, 0.8));
      rz += s.side * 0.13 * (a * (1 - b) - b * (1 - e));
    }
    // --- bar 18: the wall runs with him (neighbouring columns bob in opposition on the four sixteenths)
    if (bar === 18 && x < 0.95) {
      const n = Math.floor(x / 0.2 + 1e-6), u = ease.outCubic(span(x - n * 0.2, 0, 0.08));
      const v = (k) => (k < 0 || k > 3 ? 0 : (k + col) % 2 ? 1 : -1);
      const p = lerp(v(n - 1), v(n), u);
      dy += 0.2 * Math.max(0, p);
      rz += -0.08 * p;
    }
    // --- take-off snare: turn (inward) until the card is a slit for the camera, and rise; hang; slam flat on the kick
    if (x >= 0.8 && x < 1.75) {
      const view = Math.atan2(s.side * (s.pos[0] - cam[0]), Math.max(0.5, cam[2] - s.pos[2]));   // how far off the camera's axis the card stands
      const slit = Math.PI / 2 + view - 0.13;                    // 7 degrees short of edge-on: a sliver of the face, never the back
      let e;
      if (x < 1.4) { e = ease.outCubic(span(x, 0.8 + col / 30, 0.8 + col / 30 + 0.16)); dy += 0.42 * (lp.lift / 0.66); }
      else e = 1 - ease.outBack(span(x, 1.4, 1.53), 2.4);
      spin -= slit * e;
    }
    // --- ticks: rows hop in turn; a shimmy on +3.0
    dy += 0.26 * hop((x - 1.6) / 0.17) * (row % 2 === 0 ? 1 : 0) + 0.26 * hop((x - 1.8) / 0.17) * (row % 2 === 1 ? 1 : 0);
    if (x >= 3.0) rz += 0.1 * ((row + col) % 2 ? 1 : -1) * decay(x - 3.0, 0.05) * Math.cos((x - 3.0) * 38);
    // --- snare +2.4: column after column the cards swing to face centre stage and snap back (never past edge-on)
    if (bar !== 19 && x >= 2.4) {
      const step = bar === 20 ? 1 : 2, k = bar === 20 ? 0.7 : 1, u = x - 2.4 - (col * step) / 30;
      spin -= 1.5 * ease.outCubic(span(u, 0, 0.09 * k)) * (1 - ease.outBack(span(u, 0.11 * k, 0.3 * k), 1.8));
    }
    // --- bar 17: rise and fall
    if (bar === 17 && x >= 2.8) {
      const up = ease.outBack(span(x, 2.8, 2.93), 1.6), down = ease.inQuad(span(x, 3.0, 3.06));
      dy += 0.4 * up * (1 - down) + 0.06 * hop((x - 3.06) / 0.12);
    }
    // --- 62.8: to the backs; the 56 eyes follow his head
    spin += Math.PI * backs;
    if (backs > 0) {
      const px = s.pos[0], py = s.pos[1], pz = s.pos[2], k = clamp(backs);
      yaw += (Math.atan2(head[0] - px, 0.6 - pz) - s.ry) * 0.3 * k;
      rx += Math.atan2(py - head[1], Math.hypot(px - head[0], pz - 0.6)) * 0.55 * k;
    }
    // --- 66.8: the deck bows, in one move: every card tips its head forward, drops a hand's breadth and looks away
    const shut = ease.outBack(span(t, T_SHUT, T_SHUT + 0.1), 1.4);
    if (shut > 0) { rx = lerp(rx, 0.2, shut); yaw *= 1 - clamp(shut); rz *= 1 - clamp(shut); dy -= 0.1 * shut; }

    g.position.y += dy; g.position.z += dz;
    g.rotation.x += rx; g.rotation.y += s.side * spin + yaw; g.rotation.z += rz;
  }
}
