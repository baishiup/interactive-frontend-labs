import { STYLE_CONFIG } from "../helper/contants";
import Log from "../helper/log";
import BaseModule from "./_baseModule";

type RectType = { x: number; y: number; width: number; height: number };
type PointType = [number, number];

export default class Draw extends BaseModule {
  private el!: HTMLCanvasElement;
  public ctx!: CanvasRenderingContext2D;
  public style = STYLE_CONFIG;

  public dpr() {
    return window.devicePixelRatio || 1;
  }

  public npx(px: number) {
    return px * this.dpr();
  }

  public npxLine(px: number) {
    const n = this.npx(px);
    return n > 0 ? n - 0.5 : 0.5;
  }

  public get drawWidth() {
    return this.el.width;
  }

  public get drawHeight() {
    return this.el.height;
  }

  public get canvasWidth() {
    return Number(this.el.style.width.split("px")[0]);
  }

  public get canvasHeight() {
    return Number(this.el.style.height.split("px")[0]);
  }

  public prepare() {
    this.el = this.moduleInstances.Render.doms.canvas as HTMLCanvasElement;
    this.ctx = this.el.getContext("2d") as CanvasRenderingContext2D;
  }

  public genStyle() {
    this.style = { ...STYLE_CONFIG };
  }

  public resize(width: number, height: number) {
    const floorWidth = Math.floor(width);
    const floorHeight = Math.floor(height);
    this.el.style.width = `${floorWidth}px`;
    this.el.style.height = `${floorHeight}px`;
    this.el.width = this.npx(floorWidth);
    this.el.height = this.npx(floorHeight);
  }

  public clear() {
    this.ctx.clearRect(0, 0, this.el.width, this.el.height);
  }

  public attr(options: Partial<CanvasRenderingContext2D>) {
    Object.assign(this.ctx, options);
    return this;
  }

  public save() {
    this.ctx.save();
    this.ctx.beginPath();
    return this;
  }

  public restore() {
    this.ctx.restore();
    return this;
  }

  public iconFont(unicode: string): string {
    if (!unicode.includes("&#x")) return unicode;
    return String.fromCharCode(parseInt(unicode.replace("&#x", "").replace(";", ""), 16));
  }

  public fillRect(x: number, y: number, w: number, h: number, fillColor = "#fff") {
    this.ctx.fillStyle = fillColor;
    this.ctx.fillRect(this.npx(x) - 0.5, this.npx(y) - 0.5, this.npx(w), this.npx(h));
    return this;
  }

  public fillText(text: string, x: number, y: number, maxWidth?: number) {
    this.ctx.fillText(text, this.npx(x), this.npx(y), maxWidth ? this.npx(maxWidth) : undefined);
    return this;
  }

  public line(points: PointType[], strokeColor = "#f6f6f6", lineWidth = 1) {
    if (points.length < 2) {
      Log.warn("line: length < 2");
      return;
    }
    this.attr({ lineWidth: this.npx(lineWidth), strokeStyle: strokeColor });
    this.ctx.beginPath();
    const [sx, sy] = points[0];
    this.ctx.moveTo(this.npxLine(sx), this.npxLine(sy));
    for (let index = 1; index < points.length; index += 1) {
      const [x, y] = points[index];
      this.ctx.lineTo(this.npxLine(x), this.npxLine(y));
    }
    this.ctx.stroke();
  }

  public fillRoundRect(rect: RectType, radius: number, fillColor = "#000") {
    this.ctx.save();
    this.ctx.translate(this.npx(rect.x), this.npx(rect.y));
    drawRoundRectPath(this.ctx, this.npx(rect.width), this.npx(rect.height), this.npx(radius));
    this.ctx.fillStyle = fillColor;
    this.ctx.fill();
    this.ctx.restore();
  }

  public strokeRoundRect(rect: RectType, radius: number, lineWidth: number, strokeColor: string) {
    this.ctx.save();
    this.ctx.translate(this.npx(rect.x), this.npx(rect.y));
    drawRoundRectPath(this.ctx, this.npx(rect.width), this.npx(rect.height), this.npx(radius));
    this.ctx.lineWidth = this.npx(lineWidth || 1);
    this.ctx.strokeStyle = strokeColor;
    this.ctx.stroke();
    this.ctx.restore();
  }

  public fillProgressArea(x: number, y: number, width: number, height: number, radius: number, fillColor: string) {
    this.fillRoundRect({ x, y, width, height }, radius, fillColor);
  }

  public measureTextWidth(str: string) {
    return this.ctx.measureText(str).width / this.dpr();
  }

  /**
   * 三角形
   */
  public fillTriangle(rect: RectType, fillColor: string, direction: "top" | "bottom") {
    const width = this.npx(rect.width);
    const height = this.npx(rect.height);
    const x = this.npx(rect.x);
    const y = this.npx(rect.y);

    this.ctx.save();
    this.ctx.beginPath();
    if (direction === "top") {
      this.ctx.moveTo(x, y + height);
      this.ctx.lineTo(x + width / 2, y);
      this.ctx.lineTo(x + width, y + height);
    } else {
      this.ctx.moveTo(x, y);
      this.ctx.lineTo(x + width / 2, y + height);
      this.ctx.lineTo(x + width, y);
    }
    this.ctx.closePath();
    this.ctx.fillStyle = fillColor;
    this.ctx.fill();
    this.ctx.restore();
  }

  public fittingString(str: string, maxWidth: number) {
    const maxWidthNpx = this.npx(maxWidth);
    let strWidth = this.ctx.measureText(str).width;
    const ellipsis = "...";
    const ellipsisWidth = this.ctx.measureText(ellipsis).width;
    if (strWidth <= maxWidthNpx || maxWidthNpx <= ellipsisWidth) return str;
    let len = str.length;
    while (strWidth >= maxWidthNpx - ellipsisWidth && len-- > 0) {
      str = str.slice(0, len);
      strWidth = this.ctx.measureText(str).width;
    }
    return `${str}${ellipsis}`;
  }
}

function drawRoundRectPath(ctx: CanvasRenderingContext2D, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(width - radius, 0);
  ctx.quadraticCurveTo(width, 0, width, radius);
  ctx.lineTo(width, height - radius);
  ctx.quadraticCurveTo(width, height, width - radius, height);
  ctx.lineTo(radius, height);
  ctx.quadraticCurveTo(0, height, 0, height - radius);
  ctx.lineTo(0, radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.closePath();
}
