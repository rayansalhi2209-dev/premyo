// Squelette articulé 2D pour les animations d'exercices.
// Angles en degrés, repère écran : 0 = vers la droite, 90 = vers le bas, -90 = vers le haut.
// Par défaut l'athlète regarde vers la droite.

export type Vec = [number, number];

/** Longueurs des segments (≈ 7,5 têtes). */
export const L = { sp1: 48, sp2: 52, neck: 12, headR: 15, ua: 50, fa: 46, th: 74, sh: 70, ft: 24 };

/** Membre : angles absolus (directe), cible de la main/cheville (inverse), ou genou visé + angle du tibia. */
export type Limb =
  | { a: [number, number]; s?: [number, number] }
  | { ik: Vec; bend: 1 | -1; s?: [number, number] }
  | { aim: Vec; lower: number; s?: [number, number] }
  /** Main posée sur un segment de jambe : f = position le long de la cuisse (0 hanche → 1 genou), off = décalage perpendiculaire. */
  | { onThigh: 0 | 1; f: number; off: number; bend: 1 | -1; s?: [number, number] };

export interface Pose {
  /** vue de face (mouvements latéraux) : bras et jambes écartés de chaque côté du corps */
  front?: boolean;
  root: Vec;
  sp: [number, number];
  head: number;
  arms: [Limb, Limb];
  legs: [Limb, Limb];
  feet: [number, number];
  /** gonflement du ventre (respiration) */
  belly?: number;
  /** intensité de contraction par muscle ciblé (0 → 1) */
  tension?: Record<string, number>;
  /** paramètres libres pour les accessoires */
  prop?: Record<string, number>;
}

export interface Keyframe {
  at: number;
  pose: Pose;
}

export interface Skeleton {
  hip: Vec;
  mid: Vec;
  neck: Vec;
  shoulder: Vec;
  head: Vec;
  headDir: number;
  arms: { base: Vec; joint: Vec; end: Vec }[];
  legs: { base: Vec; joint: Vec; end: Vec; toe: Vec }[];
  pose: Pose;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
export const dir = (a: number): Vec => [Math.cos(rad(a)), Math.sin(rad(a))];
export const add = (p: Vec, q: Vec): Vec => [p[0] + q[0], p[1] + q[1]];
export const mul = (p: Vec, k: number): Vec => [p[0] * k, p[1] * k];
export const along = (p: Vec, a: number, len: number) => add(p, mul(dir(a), len));
const angleTo = (p: Vec, q: Vec) => deg(Math.atan2(q[1] - p[1], q[0] - p[0]));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Interpolation d'angle par le plus court chemin. */
const lerpAngle = (a: number, b: number, k: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * k;
};

/** Cinématique inverse à deux os (loi des cosinus). */
function ik2(base: Vec, target: Vec, l1: number, l2: number, bend: 1 | -1): { joint: Vec; end: Vec } {
  const dx = target[0] - base[0];
  const dy = target[1] - base[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const theta = Math.atan2(dy, dx);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const upper = theta + bend * a;
  const joint: Vec = [base[0] + l1 * Math.cos(upper), base[1] + l1 * Math.sin(upper)];
  const lower = Math.atan2(target[1] - joint[1], target[0] - joint[0]);
  return { joint, end: [joint[0] + l2 * Math.cos(lower), joint[1] + l2 * Math.sin(lower)] };
}

function solveLimb(base: Vec, limb: Limb, l1: number, l2: number, ref?: Skeleton['legs']): { joint: Vec; end: Vec } {
  if ('onThigh' in limb) {
    const leg = ref![limb.onThigh];
    const a = angleTo(leg.base, leg.joint);
    const p = add(add(leg.base, mul(dir(a), Math.hypot(leg.joint[0] - leg.base[0], leg.joint[1] - leg.base[1]) * limb.f)), mul(dir(a + 90), limb.off));
    return ik2(base, p, l1, l2, limb.bend);
  }
  const [s1, s2] = limb.s ?? [1, 1];
  if ('a' in limb) {
    const joint = along(base, limb.a[0], l1 * s1);
    return { joint, end: along(joint, limb.a[1], l2 * s2) };
  }
  if ('ik' in limb) return ik2(base, limb.ik, l1 * s1, l2 * s2, limb.bend);
  const joint = along(base, angleTo(base, limb.aim), l1 * s1);
  return { joint, end: along(joint, limb.lower, l2 * s2) };
}

export function skeleton(p: Pose): Skeleton {
  const hip = p.root;
  const mid = along(hip, p.sp[0], L.sp1);
  const neck = along(mid, p.sp[1], L.sp2);
  const shoulder = along(neck, p.sp[1] + 180, 7);
  const head = along(neck, p.head, L.neck + L.headR);
  // De face : hanches et épaules ont une largeur (jambe/bras 0 d'un côté, 1 de l'autre).
  const legBase = (i: number): Vec => (p.front ? along(hip, p.sp[0] + 90, i === 0 ? 11 : -11) : hip);
  const armBase = (i: number): Vec => (p.front ? along(shoulder, p.sp[1] + 90, i === 0 ? 25 : -25) : shoulder);
  const legs = p.legs.map((limb, i) => {
    const base = legBase(i);
    const r = solveLimb(base, limb, L.th, L.sh);
    return { base, ...r, toe: along(r.end, p.feet[i], p.front ? L.ft * 0.45 : L.ft) };
  });
  const arms = p.arms.map((limb, i) => ({ base: armBase(i), ...solveLimb(armBase(i), limb, L.ua, L.fa, legs) }));
  return { hip, mid, neck, shoulder, head, headDir: p.head, arms, legs, pose: p };
}

function lerpLimb(a: Limb, b: Limb, k: number): Limb {
  const s: [number, number] | undefined = a.s || ('s' in b && b.s) ? [lerp(a.s?.[0] ?? 1, b.s?.[0] ?? 1, k), lerp(a.s?.[1] ?? 1, b.s?.[1] ?? 1, k)] : undefined;
  if ('a' in a && 'a' in b) return { a: [lerpAngle(a.a[0], b.a[0], k), lerpAngle(a.a[1], b.a[1], k)], s };
  if ('ik' in a && 'ik' in b) return { ik: [lerp(a.ik[0], b.ik[0], k), lerp(a.ik[1], b.ik[1], k)], bend: a.bend, s };
  if ('aim' in a && 'aim' in b) return { aim: [lerp(a.aim[0], b.aim[0], k), lerp(a.aim[1], b.aim[1], k)], lower: lerpAngle(a.lower, b.lower, k), s };
  if ('onThigh' in a && 'onThigh' in b) return { onThigh: a.onThigh, f: lerp(a.f, b.f, k), off: lerp(a.off, b.off, k), bend: a.bend };
  return k < 0.5 ? a : b;
}

function lerpRecord(a: Record<string, number> = {}, b: Record<string, number> = {}, k: number) {
  const out: Record<string, number> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) out[key] = lerp(a[key] ?? 0, b[key] ?? 0, k);
  return out;
}

export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  return {
    front: a.front,
    root: [lerp(a.root[0], b.root[0], k), lerp(a.root[1], b.root[1], k)],
    sp: [lerpAngle(a.sp[0], b.sp[0], k), lerpAngle(a.sp[1], b.sp[1], k)],
    head: lerpAngle(a.head, b.head, k),
    arms: [lerpLimb(a.arms[0], b.arms[0], k), lerpLimb(a.arms[1], b.arms[1], k)],
    legs: [lerpLimb(a.legs[0], b.legs[0], k), lerpLimb(a.legs[1], b.legs[1], k)],
    feet: [lerpAngle(a.feet[0], b.feet[0], k), lerpAngle(a.feet[1], b.feet[1], k)],
    belly: lerp(a.belly ?? 1, b.belly ?? 1, k),
    tension: lerpRecord(a.tension, b.tension, k),
    prop: lerpRecord(a.prop, b.prop, k),
  };
}

/**
 * Pose à l'instant u (0 → 1) du cycle : montée et descente en douceur entre les positions clés,
 * ou vitesse constante (`linear`, pour un mouvement continu comme le pédalage).
 */
export function poseAt(frames: Keyframe[], u: number, linear = false): Pose {
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (u >= a.at && u <= b.at) {
      const k = b.at === a.at ? 1 : (u - a.at) / (b.at - a.at);
      return lerpPose(a.pose, b.pose, linear ? k : (1 - Math.cos(Math.PI * k)) / 2);
    }
  }
  return frames[frames.length - 1].pose;
}
