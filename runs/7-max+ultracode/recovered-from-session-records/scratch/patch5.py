import sys
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        if a not in s: sys.exit("missing in %s: %s" % (p, a[:80]))
        s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(s)
S = "mv/src/scenes/s08_kings.js"
patch(S, [
  ("    stage.mirror.enabled = true; stage.mirror.gain = 0.5;\n    stage.twin = g;",
   "    stage.mirror.enabled = true; stage.mirror.gain = lerp(0.5, 0.4, ge);            // the warm world in the floor is kept quiet while the room is cold\n    stage.twin = g;"),
  ("    room.dust.material.uniforms.uGain.value = 1.6;\n    room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1); room.group.visible = true;",
   """    // (other scenes move, tint and scale parts of the shared room: put everything back)
    room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1); room.group.visible = true;
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const L of [room.wall, room.floor, room.beam]) L.material.uniforms.uTint.value.set(1, 1, 1);"""),
  ("    deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);\n    deck.base(t);",
   "    deck.group.visible = true; deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);\n    deck.base(t);"),
  ("      c.face = kit.card(deck.keys[i]);                       // (other scenes may have swapped a face)",
   "      c.face = kit.card(deck.keys[i]); c.material.uniforms.uTint.value.set(1, 1, 1);          // (other scenes swap faces and tint cards)"),
  ("    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; }",
   "    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }"),
])
print("ok")
