import {
  type Vec2,
  add,
  angle,
  cross,
  distanceSq,
  fromAngle,
  scale,
  sub,
  vec2,
} from './vec2';

export interface Segment {
  readonly a: Vec2;
  readonly b: Vec2;
}

export interface RayHit {
  readonly point: Vec2;
  readonly angle: number;
  readonly distSq: number;
}

export interface VisibilityResult {
  readonly polygon: Vec2[];
  readonly rays: RayHit[];
  readonly rayCount: number;
  readonly computeTimeMs: number;
}

const EPSILON = 1e-9;
const RAY_ANGLE_OFFSET = 0.0001;

/** Helper untuk membuat 4 segmen dinding dari kotak rintangan */
export const createBoxSegments = (
  x: number,
  y: number,
  width: number,
  height: number
): Segment[] => {
  const tl = vec2(x, y);
  const tr = vec2(x + width, y);
  const br = vec2(x + width, y + height);
  const bl = vec2(x, y + height);

  return [
    { a: tl, b: tr },
    { a: tr, b: br },
    { a: br, b: bl },
    { a: bl, b: tl },
  ];
};

/**
 * Menembakkan satu sinar dari `origin` ke arah vektor satuan `dir`
 * dan mengembalikan titik potong terdekat terhadap seluruh segmen dinding.
 */
export const castSingleRay = (
  origin: Vec2,
  dir: Vec2,
  segments: readonly Segment[],
  maxDistance: number
): Vec2 | null => {
  let closestT = maxDistance;
  let hitFound = false;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segVec = sub(seg.b, seg.a);
    const denom = cross(dir, segVec);

    // Jika determinan mendekati 0, sinar sejajar dengan segmen dinding
    if (Math.abs(denom) < EPSILON) continue;

    const originToA = sub(seg.a, origin);
    const t = cross(originToA, segVec) / denom;
    const u = cross(originToA, dir) / denom;

    // Validasi bahwa perpotongan berada di depan sumber cahaya (t >= 0)
    // dan tepat di dalam rentang segmen dinding (0 <= u <= 1)
    if (t >= 0 && t <= closestT && u >= 0 && u <= 1) {
      closestT = t;
      hitFound = true;
    }
  }

  return hitFound ? add(origin, scale(dir, closestT)) : null;
};

/**
 * Menghitung poligon area cahaya (visibility polygon) menggunakan teknik
 * endpoint-directed raycasting (3 sinar per titik sudut unik).
 */
export const computeVisibilityPolygon = (
  origin: Vec2,
  segments: readonly Segment[],
  maxRadius = 2000
): VisibilityResult => {
  const startTime = performance.now();

  // 1. Kumpulkan titik sudut unik agar sudut yang bersinggungan tidak ditembak ganda
  const uniquePoints = new Map<string, Vec2>();
  for (let i = 0; i < segments.length; i++) {
    const { a, b } = segments[i];
    uniquePoints.set(`${a.x.toFixed(3)},${a.y.toFixed(3)}`, a);
    uniquePoints.set(`${b.x.toFixed(3)},${b.y.toFixed(3)}`, b);
  }

  // 2. Hitung sudut setiap titik lalu tambahkan offset +/- 0.0001 rad
  const targetAngles: number[] = [];
  uniquePoints.forEach((pt) => {
    const baseAngle = angle(sub(pt, origin));
    targetAngles.push(
      baseAngle - RAY_ANGLE_OFFSET,
      baseAngle,
      baseAngle + RAY_ANGLE_OFFSET
    );
  });

  // 3. Tembakkan sinar untuk setiap sudut dan kumpulkan titik potong terdekat
  const hits: RayHit[] = [];
  for (let i = 0; i < targetAngles.length; i++) {
    const theta = targetAngles[i];
    const dir = fromAngle(theta);
    const hitPoint = castSingleRay(origin, dir, segments, maxRadius);

    if (hitPoint) {
      hits.push({
        point: hitPoint,
        angle: theta,
        distSq: distanceSq(origin, hitPoint),
      });
    }
  }

  // 4. Urutkan titik potong berdasarkan sudut agar membentuk poligon tertutup yang rapi
  hits.sort((a, b) => a.angle - b.angle);

  const computeTimeMs = performance.now() - startTime;

  return {
    polygon: hits.map((h) => h.point),
    rays: hits,
    rayCount: targetAngles.length,
    computeTimeMs,
  };
};
