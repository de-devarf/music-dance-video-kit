// The kit: the objects shared by all scenes. Scenes receive it in init(stage, kit) and update(t, stage, kit).
//   kit.jack    the hero Puppet (with his twin)                          -> core/puppet.js   Puppet
//   kit.jackB   a second, independent Puppet of the Jack (for canons: give it the pose of a sixteenth earlier)
//   kit.room    the gold room                                            -> core/world.js    Room
//   kit.deck    the 56 cards                                             -> core/world.js    Deck
//   kit.hero    the live Jack-of-Mirrors court card                      -> core/world.js    HeroCard
//   kit.back    texture of the card back;  kit.card(key, size?) cached card-face texture ("KS", "QE", "7D", ...)
//   kit.use(obj, root)   put a shared object into your scene's root (call it in update(); it is cheap) and return it
// One instance of each exists for the whole video and each is built the first time it is touched. A scene must
// call kit.use() for what it shows and set its state every subframe (room.set, deck.base, jack.set, hero.paint):
// nothing carries over between scenes or frames. Before every scene update main.js calls kit.reset(), which puts
// the shared objects back to neutral (origin, visible, opacity and gain 1, no tint); deck.base() does the same
// for the 56 cards.
import { Puppet } from "./core/puppet.js";
import { cardTexture } from "./core/cards.js";
import { Room, Deck, HeroCard } from "./core/world.js";

export async function buildKit(stage) {
  const made = {};
  const lazy = (name, make) => ({ get() { return made[name] || (made[name] = make()); }, enumerable: true });
  const kit = {
    card: (key, size = 716) => cardTexture(key, size),
    use(obj, root) { const g = obj.group || obj; if (g.parent !== root) root.add(g); return obj; },
    /** Put every shared object that exists back to its neutral state (transform, visibility, material settings).
     *  main.js calls this before every scene update, so nothing leaks from one scene - or one frame - into another. */
    reset() { for (const k of ["jack", "jackB", "room", "hero"]) if (made[k]) made[k].reset(); },
  };
  Object.defineProperties(kit, {
    back: lazy("back", () => cardTexture("back", 1434)),
    jack: lazy("jack", () => new Puppet(stage, { skin: "jack", back: kit.back })),
    jackB: lazy("jackB", () => new Puppet(stage, { skin: "jack", back: kit.back, px: 1024 })),
    room: lazy("room", () => new Room(stage)),
    deck: lazy("deck", () => new Deck(stage)),
    hero: lazy("hero", () => new HeroCard(stage)),
  });
  return kit;
}
