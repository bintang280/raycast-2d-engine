export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export const vec2 = (x: number, y: number): Vec2 => ({ x, y });

export const ZERO: Vec2 = vec2(0, 0);

export const add = (a: Vec2, b: Vec2): Vec2 => ({
  x: a.x + b.x,
  y: a.y + b.y,
});

export const sub = (a: Vec2, b: Vec2): Vec2 => ({
  x: a.x - b.x,
  y: a.y - b.y,
});

export const scale = (v: Vec2, s: number): Vec2 => ({
  x: v.x * s,
  y: v.y * s,
});

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;

/**
 * 2D scalar cross product (determinan): a.x * b.y - a.y * b.x
 * Inti perhitungan titik potong antara sinar cahaya dan segmen dinding.
 */
export const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;

export const lengthSq = (v: Vec2): number => v.x * v.x + v.y * v.y;

export const length = (v: Vec2): number => Math.hypot(v.x, v.y);

export const distanceSq = (a: Vec2, b: Vec2): number => lengthSq(sub(a, b));

export const distance = (a: Vec2, b: Vec2): number => length(sub(a, b));

export const normalize = (v: Vec2): Vec2 => {
  const len = length(v);
  return len === 0 ? ZERO : { x: v.x / len, y: v.y / len };
};

/** Membuat vektor arah satuan dari sudut dalam radian */
export const fromAngle = (radians: number): Vec2 => ({
  x: Math.cos(radians),
  y: Math.sin(radians),
});

/** Menghitung sudut arah vektor dalam radian (-PI hingga PI) */
export const angle = (v: Vec2): number => Math.atan2(v.y, v.x);
