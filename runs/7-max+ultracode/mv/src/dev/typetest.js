// Type specimen for choosing the lettering.
import { Layer, PAL } from "../core/paper.js";
export async function init(stage) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  return () => {
    stage.reset(); stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0; stage.post.bloom = 0.1;
    L.draw((g) => {
      g.fillStyle = "#101118"; g.fillRect(-8, -4.5, 16, 9);
      const rows = [
        ["InterVar", 900, 0, "THE WALL  DON'T YOU LIE  J Q K A 10"],
        ["InterVar", 800, 0.03, "THE WALL  DON'T YOU LIE  J Q K A 10"],
        ["InterVar", 300, 0.25, "MIRROR  ON SURFACE  J Q K A 10"],
        ["LatoBlk", 900, 0, "THE WALL  DON'T YOU LIE  J Q K A 10"],
        ["LatoBlk", 900, 0.08, "THE WALL  FAKE LOVE  MIRROR"],
        ["LatoLight", 300, 0.3, "MIRROR  XX XXXXXXX XXXXX XXXX"],
        ["LatoBold", 700, 0.12, "THE KING ... K OF SPADES   1 2 3 4 5 6 7 8 9 10"],
      ];
      rows.forEach(([font, weight, sp, text], i) => {
        L.text(text, -7.6, 3.6 - i * 1.15, 0.72, { font, weight, color: PAL.ivory, align: "left", spacing: sp * 0.72 });
        L.text(`${font} ${weight} sp ${sp}`, -7.6, 3.6 - i * 1.15 - 0.55, 0.16, { font: "InterVar", weight: 500, color: "#7fd", align: "left" });
      });
    });
  };
}
