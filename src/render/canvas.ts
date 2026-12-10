import type { Vec2 } from '../engine/vec2';
import type { Segment, VisibilityResult } from '../engine/raycast';

export interface LightSource {
  id: string;
  position: Vec2;
  radius: number;
  color: string; // Format hex: "#38bdf8"
  intensity: number; // 0.1 - 1.0
}

export interface RenderOptions {
  readonly showDebugRays: boolean;
  readonly showGrid: boolean;
}

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export class CanvasRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Gagal menginisialisasi konteks 2D HTML5 Canvas.');
    }
    this.ctx = context;
    this.resize();
  }

  public getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public clear(showGrid: boolean): void {
    const { ctx, width, height } = this;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, width, height);

    if (showGrid) {
      const gridSize = 40;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    }
  }

  public renderLight(
    light: LightSource,
    visibility: VisibilityResult,
    options: RenderOptions
  ): void {
    const { ctx } = this;
    const { polygon, rays } = visibility;
    if (polygon.length < 3) return;

    ctx.save();

    // Bentuk area kliping sesuai hasil visibility polygon
    ctx.beginPath();
    ctx.moveTo(polygon[0].x, polygon[0].y);
    for (let i = 1; i < polygon.length; i++) {
      ctx.lineTo(polygon[i].x, polygon[i].y);
    }
    ctx.closePath();
    ctx.clip();

    // Gunakan additive blending agar cahaya dari beberapa lampu saling menyatu realistis
    ctx.globalCompositeOperation = 'lighter';

    const gradient = ctx.createRadialGradient(
      light.position.x,
      light.position.y,
      0,
      light.position.x,
      light.position.y,
      light.radius
    );
    gradient.addColorStop(0, hexToRgba(light.color, 0.85 * light.intensity));
    gradient.addColorStop(0.35, hexToRgba(light.color, 0.35 * light.intensity));
    gradient.addColorStop(1, hexToRgba(light.color, 0));

    ctx.fillStyle = gradient;
    ctx.fillRect(
      light.position.x - light.radius,
      light.position.y - light.radius,
      light.radius * 2,
      light.radius * 2
    );

    ctx.restore();

    // Gambar garis sinar dan titik potong saat Debug Mode aktif
    if (options.showDebugRays) {
      ctx.save();
      ctx.strokeStyle = hexToRgba(light.color, 0.28);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < rays.length; i++) {
        ctx.moveTo(light.position.x, light.position.y);
        ctx.lineTo(rays[i].point.x, rays[i].point.y);
      }
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < rays.length; i++) {
        ctx.fillRect(rays[i].point.x - 1.5, rays[i].point.y - 1.5, 3, 3);
      }
      ctx.restore();
    }

    // Titik inti sumber cahaya
    ctx.save();
    ctx.beginPath();
    ctx.arc(light.position.x, light.position.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = light.color;
    ctx.stroke();
    ctx.restore();
  }

  public renderSegments(segments: readonly Segment[], showVertices: boolean): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    ctx.beginPath();
    for (let i = 0; i < segments.length; i++) {
      const { a, b } = segments[i];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    if (showVertices) {
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < segments.length; i++) {
        const { a, b } = segments[i];
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.5, 0, Math.PI * 2);
        ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
