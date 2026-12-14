// 2D graphics drawn over the picture (type, crop marks, counters). Coordinates are in a 1920x1080 space.
export class Overlay {
  constructor(W, H) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = W; this.canvas.height = H;
    this.g = this.canvas.getContext("2d");
    this.s = W / 1920;
    this.items = [];
  }
  begin() {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(this.s, 0, 0, this.s, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.shadowBlur = 0; g.filter = "none";
    return g;
  }
  font(px, tracking = 0) {
    this.g.font = `${px}px "Bebas Neue"`;
    this.g.letterSpacing = `${tracking}px`;
  }
}
