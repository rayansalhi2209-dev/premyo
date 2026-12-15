// Moteur de figures PREMYO : un athlète en pictogramme, posé par angles ou par cible (cinématique inverse),
// interpolé entre plusieurs positions pour montrer le mouvement. Aucun rendu ici : on produit des formes SVG.
//
// Repère : sol en y = 0, y négatif vers le haut. Angles absolus en degrés : 0 = droite, 90 = bas, -90 = haut.
// Par défaut l'athlète regarde vers la droite (vue de profil).

export type V = [number, number];

const RAD = Math.PI / 180;
const dir = (a: number): V => [Math.cos(a * RAD), Math.sin(a * RAD)];
const add = (p: V, q: V): V => [p[0] + q[0], p[1] + q[1]];
const sub = (p: V, q: V): V => [p[0] - q[0], p[1] - q[1]];
const mul = (p: V, k: number): V => [p[0] * k, p[1] * k];
const len = (p: V) => Math.hypot(p[0], p[1]);
const angOf = (p: V) => Math.atan2(p[1], p[0]) / RAD;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (p: V, q: V, t: number): V => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
/** interpolation d'angle par le plus court chemin */
const lerpA = (a: number, b: number, t: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
};
/** perpendiculaire « gauche » d'une direction (rotation de -90°) */
const perp = (p: V): V => [p[1], -p[0]];

/** Proportions du corps (unités du dessin, ~0,76 unité par cm). */
export const BODY = {
  thigh: 32,
  shin: 31,
  torso: 44,
  upper: 24,
  fore: 22,
  head: 8.2,
  headGap: 14,
  /** hauteur de la cheville quand le pied est à plat */
  ankle: 4.6,
};

export type Side = 'N' | 'F';
export type SegRef = 'torso' | `${'thigh' | 'shin' | 'upper' | 'fore'}${Side}`;
export type Joint =
  | 'root'
  | 'shoulder'
  | 'head'
  | `${'hip' | 'knee' | 'ankle' | 'toe' | 'heel' | 'shoulder' | 'elbow' | 'wrist' | 'hand'}${Side}`;

/** Cible d'un membre : un point du monde, ou un point le long d'un segment (0 = début, 1 = fin), décalé sur le côté. */
export type Target = V | { on: SegRef; at: number; off?: number; dx?: number; dy?: number };

export interface LimbSpec {
  /** angles absolus [segment 1, segment 2] */
  a?: [number, number];
  /** cible de la cheville / du poignet (cinématique inverse) */
  to?: Target;
  /** sens de flexion du genou / du coude */
  bend?: 1 | -1;
  /** angle du pied ou de la main (absolu) */
  end?: number;
  /** raccourci de perspective [segment 1, segment 2] */
  len?: [number, number];
  /** hauteur de l'arc décrit par la cible pour arriver à cette position (pied levé pendant un pas) */
  lift?: number;
}

export interface Pose {
  root: V;
  torso: number;
  /** courbure du dos : > 0 dos rond, < 0 dos creusé */
  bend?: number;
  /** angle de la tête relatif au buste */
  head?: number;
  /** raccourci du buste (perspective) */
  torsoLen?: number;
  legN: LimbSpec;
  legF?: LimbSpec;
  armN: LimbSpec;
  armF?: LimbSpec;
}

export type Muscle =
  | 'quadriceps'
  | 'ischios'
  | 'mollets'
  | 'fessiers'
  | 'adducteurs'
  | 'abdos'
  | 'tronc'
  | 'lombaires'
  | 'dos'
  | 'colonne'
  | 'psoas'
  | 'chevilles'
  | 'hanches'
  | 'thoracique'
  | 'respiration';

export const MUSCLE_LABEL: Record<Muscle, string> = {
  quadriceps: 'Quadriceps',
  ischios: 'Ischio-jambiers',
  mollets: 'Mollets',
  fessiers: 'Fessiers',
  adducteurs: 'Adducteurs',
  abdos: 'Abdominaux',
  tronc: 'Gainage du tronc',
  lombaires: 'Lombaires',
  dos: 'Haut du dos',
  colonne: 'Colonne vertébrale',
  psoas: 'Fléchisseurs de hanche',
  chevilles: 'Chevilles',
  hanches: 'Hanches',
  thoracique: 'Haut du dos (rotation)',
  respiration: 'Respiration',
};

export interface Zone {
  m: Muscle;
  side?: Side | 'both';
}

export type Prop =
  | { t: 'chair'; x: number; seat?: number; flip?: boolean; bench?: boolean }
  | { t: 'wall'; x: number; h?: number }
  | { t: 'step'; x: number; w: number; h: number }
  | { t: 'sofa'; x: number; w: number }
  | { t: 'roller'; x: number }
  | { t: 'bike'; x: number }
  | { t: 'mat'; x: number; y: number; w: number; h: number }
  | { t: 'band'; from: Joint | Target; to: Joint | Target }
  | { t: 'loop'; on: SegRef; at: number }
  | { t: 'dumbbell'; at: 'handN' | 'handF' };

export interface Visual {
  view?: 'side' | 'front' | 'top';
  poses: Pose[];
  /** durée de chaque transition (ms) */
  move: number | number[];
  /** temps de pause sur chaque position (ms) */
  hold?: number | number[];
  /** aller-retour (par défaut) ou cycle continu */
  loop?: 'pingpong' | 'cycle';
  ease?: 'sine' | 'linear';
  /** articulation qui reste immobile (le corps se déplace autour) */
  anchor?: Joint;
  /** articulation dont on dessine la trajectoire en vue fixe */
  track?: Joint;
  zones: Zone[];
  props?: Prop[];
  /** position montrée en vue fixe (par défaut la dernière) */
  key?: number;
  /** pas de ligne de sol (vue de dessus) */
  noGround?: boolean;
}

/* ------------------------------------------------------------------ */
/* Résolution d'une position                                           */
/* ------------------------------------------------------------------ */

interface LimbState {
  ik: V | null;
  a1: number;
  a2: number;
  bend: number;
  end: number;
  l1: number;
  l2: number;
  lift: number;
}

interface State {
  root: V;
  torso: number;
  bend: number;
  head: number;
  torsoLen: number;
  legN: LimbState;
  legF: LimbState;
  armN: LimbState;
  armF: LimbState;
}

export interface Frame {
  view: 'side' | 'front' | 'top';
  root: V;
  shoulder: V;
  ctrl: V;
  torsoDir: number;
  head: V;
  j: Record<Joint, V>;
  /** angles résolus de chaque segment (pour dessiner) */
  seg: Record<string, { from: V; to: V }>;
  foot: Record<Side, { ankle: V; angle: number }>;
  hand: Record<Side, { wrist: V; angle: number }>;
}

const LIMB_LEN = { leg: [BODY.thigh, BODY.shin], arm: [BODY.upper, BODY.fore] } as const;

function ik(base: V, target: V, l1: number, l2: number, bend: number): [number, number] {
  const d = sub(target, base);
  const dist = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, len(d)));
  const th = angOf(d);
  const c = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const al = Math.acos(Math.max(-1, Math.min(1, c))) / RAD;
  const a1 = th + bend * al;
  const j = add(base, mul(dir(a1), l1));
  // la cible est ramenée à portée : le 2e segment vise la cible réelle
  return [a1, angOf(sub(target, j))];
}

function attach(view: Frame['view'], root: V, shoulder: V, torsoDir: number) {
  const p = perp(dir(torsoDir));
  if (view === 'side') return { hipN: root, hipF: root, shN: shoulder, shF: shoulder };
  const hs = 5.5;
  const ss = 10.5;
  return {
    hipN: add(root, mul(p, hs)),
    hipF: add(root, mul(p, -hs)),
    shN: add(shoulder, mul(p, ss)),
    shF: add(shoulder, mul(p, -ss)),
  };
}

/** Construit les articulations à partir d'un état (les cibles IK sont déjà en coordonnées monde). */
function build(view: Frame['view'], s: State): Frame {
  const L = BODY.torso * s.torsoLen;
  const shoulder = add(s.root, mul(dir(s.torso), L));
  const mid = lerpV(s.root, shoulder, 0.5);
  // dos rond : le milieu du buste part vers l'arrière (perpendiculaire gauche de la direction)
  const ctrl = add(mid, mul(perp(dir(s.torso)), s.bend * L * 0.5));
  const endTan = angOf(sub(shoulder, ctrl));
  const headAng = endTan + s.head;
  const head = add(shoulder, mul(dir(headAng), BODY.headGap));
  const at = attach(view, s.root, shoulder, s.torso);

  const j = { root: s.root, shoulder, head } as Record<Joint, V>;
  const seg: Frame['seg'] = { torso: { from: s.root, to: shoulder } };
  const foot = {} as Frame['foot'];
  const hand = {} as Frame['hand'];

  for (const side of ['N', 'F'] as const) {
    for (const kind of ['leg', 'arm'] as const) {
      const ls = s[`${kind}${side}`];
      const base = kind === 'leg' ? (side === 'N' ? at.hipN : at.hipF) : side === 'N' ? at.shN : at.shF;
      const l1 = LIMB_LEN[kind][0] * ls.l1;
      const l2 = LIMB_LEN[kind][1] * ls.l2;
      const [a1, a2] = ls.ik ? ik(base, ls.ik, l1, l2, ls.bend) : [ls.a1, ls.a2];
      const mj = add(base, mul(dir(a1), l1));
      const ej = add(mj, mul(dir(a2), l2));
      if (kind === 'leg') {
        j[`hip${side}`] = base;
        j[`knee${side}`] = mj;
        j[`ankle${side}`] = ej;
        const fa = Number.isNaN(ls.end) ? a2 - 90 : ls.end;
        const fd = dir(fa);
        const fp = perp(fd);
        // le pied part un peu derrière la cheville et descend sous elle
        j[`heel${side}`] = add(ej, add(mul(fd, -2), mul(fp, -2)));
        j[`toe${side}`] = add(ej, add(mul(fd, 10.5), mul(fp, -2.4)));
        foot[side] = { ankle: ej, angle: fa };
        seg[`thigh${side}`] = { from: base, to: mj };
        seg[`shin${side}`] = { from: mj, to: ej };
      } else {
        j[`shoulder${side}`] = base;
        j[`elbow${side}`] = mj;
        j[`wrist${side}`] = ej;
        const ha = Number.isNaN(ls.end) ? a2 : ls.end;
        j[`hand${side}`] = add(ej, mul(dir(ha), 3.4));
        hand[side] = { wrist: ej, angle: ha };
        seg[`upper${side}`] = { from: base, to: mj };
        seg[`fore${side}`] = { from: mj, to: ej };
      }
    }
  }
  return { view, root: s.root, shoulder, ctrl, torsoDir: s.torso, head, j, seg, foot, hand };
}

function pointOn(f: Frame, t: Target): V {
  if (Array.isArray(t)) return t;
  const sgm = f.seg[t.on];
  const d = sub(sgm.to, sgm.from);
  const p = add(sgm.from, mul(d, t.at));
  const n = perp(mul(d, 1 / (len(d) || 1)));
  return add(p, [n[0] * (t.off ?? 0) + (t.dx ?? 0), n[1] * (t.off ?? 0) + (t.dy ?? 0)]);
}

const LIMBS = ['legN', 'legF', 'armN', 'armF'] as const;
type LimbKey = (typeof LIMBS)[number];

function specOf(p: Pose, k: LimbKey): LimbSpec {
  if (k === 'legF') return p.legF ?? p.legN;
  if (k === 'armF') return p.armF ?? p.armN;
  return p[k];
}

/** Résout une position seule : les cibles le long d'un segment sont calculées en deux passes. */
function resolvePose(view: Frame['view'], p: Pose): State {
  const mk = (k: LimbKey, ikPt: V | null): LimbState => {
    const sp = specOf(p, k);
    const isLeg = k.startsWith('leg');
    return {
      ik: ikPt,
      a1: sp.a?.[0] ?? 90,
      a2: sp.a?.[1] ?? 90,
      bend: sp.bend ?? (isLeg ? -1 : 1),
      end: sp.end ?? NaN,
      l1: sp.len?.[0] ?? 1,
      l2: sp.len?.[1] ?? 1,
      lift: sp.lift ?? 0,
    };
  };
  const base: State = {
    root: p.root,
    torso: p.torso,
    bend: p.bend ?? 0,
    head: p.head ?? 0,
    torsoLen: p.torsoLen ?? 1,
    legN: mk('legN', null),
    legF: mk('legF', null),
    armN: mk('armN', null),
    armF: mk('armF', null),
  };
  // 1re passe : cibles absolues ; 2e passe : cibles posées sur un segment (ex. mains sur la cuisse)
  for (const k of LIMBS) {
    const to = specOf(p, k).to;
    if (to && Array.isArray(to)) base[k].ik = to;
  }
  let f = build(view, base);
  for (const k of LIMBS) {
    const to = specOf(p, k).to;
    if (to && !Array.isArray(to)) base[k].ik = pointOn(f, to);
  }
  f = build(view, base);
  // on fige les angles résolus (utile quand la position voisine n'utilise pas d'IK)
  for (const k of LIMBS) {
    const kind = k.startsWith('leg') ? 'leg' : 'arm';
    const side = k.endsWith('N') ? 'N' : 'F';
    const a = kind === 'leg' ? f.seg[`thigh${side}`] : f.seg[`upper${side}`];
    const b = kind === 'leg' ? f.seg[`shin${side}`] : f.seg[`fore${side}`];
    base[k].a1 = angOf(sub(a.to, a.from));
    base[k].a2 = angOf(sub(b.to, b.from));
    if (Number.isNaN(base[k].end)) base[k].end = kind === 'leg' ? f.foot[side].angle : f.hand[side].angle;
  }
  return base;
}

function mixLimb(a: LimbState, b: LimbState, t: number): LimbState {
  const both = a.ik && b.ik;
  let ikPt: V | null = null;
  if (both) {
    ikPt = lerpV(a.ik!, b.ik!, t);
    // arc de levée vers la position b (pied qui décolle pendant le pas)
    if (b.lift) ikPt = [ikPt[0], ikPt[1] - b.lift * Math.sin(Math.PI * t)];
  }
  return {
    ik: ikPt,
    a1: lerpA(a.a1, b.a1, t),
    a2: lerpA(a.a2, b.a2, t),
    bend: t < 0.5 ? a.bend : b.bend,
    end: lerpA(a.end, b.end, t),
    l1: lerp(a.l1, b.l1, t),
    l2: lerp(a.l2, b.l2, t),
    lift: 0,
  };
}

function mix(a: State, b: State, t: number): State {
  return {
    root: lerpV(a.root, b.root, t),
    torso: lerpA(a.torso, b.torso, t),
    bend: lerp(a.bend, b.bend, t),
    head: lerpA(a.head, b.head, t),
    torsoLen: lerp(a.torsoLen, b.torsoLen, t),
    legN: mixLimb(a.legN, b.legN, t),
    legF: mixLimb(a.legF, b.legF, t),
    armN: mixLimb(a.armN, b.armN, t),
    armF: mixLimb(a.armF, b.armF, t),
  };
}

/* ------------------------------------------------------------------ */
/* Ligne de temps                                                      */
/* ------------------------------------------------------------------ */

export interface Rig {
  vis: Visual;
  view: Frame['view'];
  states: State[];
  /** suite des étapes : [de, vers, durée du maintien, durée du mouvement] */
  steps: { from: number; to: number; hold: number; move: number }[];
  total: number;
  anchorAt: V | null;
}

export function makeRig(vis: Visual): Rig {
  const view = vis.view ?? 'side';
  const states = vis.poses.map((p) => resolvePose(view, p));
  const n = states.length;
  const order: number[] = [];
  if (n === 1) order.push(0);
  else if ((vis.loop ?? (n > 2 ? 'cycle' : 'pingpong')) === 'cycle') for (let i = 0; i < n; i++) order.push(i);
  else {
    for (let i = 0; i < n; i++) order.push(i);
    for (let i = n - 2; i > 0; i--) order.push(i);
  }
  const pick = (v: number | number[] | undefined, i: number, d: number) => (v === undefined ? d : Array.isArray(v) ? (v[i] ?? v[v.length - 1]) : v);
  const steps = order.map((from, i) => ({
    from,
    to: order[(i + 1) % order.length],
    hold: pick(vis.hold, i, 500),
    move: pick(vis.move, i, 1200),
  }));
  const total = steps.reduce((s, x) => s + x.hold + x.move, 0);
  const rig: Rig = { vis, view, states, steps, total, anchorAt: null };
  if (vis.anchor) rig.anchorAt = build(view, states[0]).j[vis.anchor];
  return rig;
}

const easeSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2; // easeInOutSine : proche du geste humain

/** Frame à l'instant ms (boucle). */
export function frameAt(rig: Rig, ms: number): Frame {
  if (rig.states.length === 1) return anchored(rig, rig.states[0]);
  let t = ((ms % rig.total) + rig.total) % rig.total;
  for (const st of rig.steps) {
    if (t < st.hold) return anchored(rig, rig.states[st.from]);
    t -= st.hold;
    if (t < st.move) {
      const k = t / st.move;
      const e = rig.vis.ease === 'linear' ? k : easeSine(k);
      return anchored(rig, mix(rig.states[st.from], rig.states[st.to], e));
    }
    t -= st.move;
  }
  return anchored(rig, rig.states[0]);
}

/** Frame entre deux positions (0 → 1), utilisé pour la trajectoire. */
export function frameBetween(rig: Rig, a: number, b: number, t: number): Frame {
  return anchored(rig, mix(rig.states[a], rig.states[b], easeSine(t)));
}

export function framePose(rig: Rig, i: number): Frame {
  return anchored(rig, rig.states[i]);
}

function anchored(rig: Rig, s: State): Frame {
  const f = build(rig.view, s);
  if (!rig.anchorAt || !rig.vis.anchor) return f;
  const off = sub(rig.anchorAt, f.j[rig.vis.anchor]);
  if (Math.abs(off[0]) < 0.01 && Math.abs(off[1]) < 0.01) return f;
  return build(rig.view, { ...s, root: add(s.root, off) });
}

/* ------------------------------------------------------------------ */
/* Dessin                                                              */
/* ------------------------------------------------------------------ */

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const pt = (p: V) => `${f1(p[0])} ${f1(p[1])}`;

/** Profil d'épaisseur : [position, rayon côté gauche, rayon côté droit]. */
type Profile = [number, number, number][];

function radiusAt(pr: Profile, t: number): [number, number] {
  for (let i = 0; i < pr.length - 1; i++) {
    const [ta, la, ra] = pr[i];
    const [tb, lb, rb] = pr[i + 1];
    if (t <= tb) {
      const k = (t - ta) / (tb - ta || 1);
      const s = k * k * (3 - 2 * k);
      return [lerp(la, lb, s), lerp(ra, rb, s)];
    }
  }
  const last = pr[pr.length - 1];
  return [last[1], last[2]];
}

/** Forme effilée le long d'une ligne (droite ou courbe), extrémités arrondies. */
function tube(pts: V[], pr: Profile): string {
  const n = pts.length;
  const L: V[] = [];
  const R: V[] = [];
  const tans: V[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const d = sub(b, a);
    const t = mul(d, 1 / (len(d) || 1));
    tans.push(t);
    const [rl, rr] = radiusAt(pr, i / (n - 1));
    const nl = perp(t);
    L.push(add(pts[i], mul(nl, rl)));
    R.push(add(pts[i], mul(nl, -rr)));
  }
  const cap = (c: V, t: V, from: number, to: number, r0: number, r1: number) => {
    const out: string[] = [];
    const base = angOf(t);
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      const a = base + lerp(from, to, u);
      out.push(`L${pt(add(c, mul(dir(a), lerp(r0, r1, u))))}`);
    }
    return out.join('');
  };
  const [rl0, rr0] = radiusAt(pr, 0);
  const [rl1, rr1] = radiusAt(pr, 1);
  let d = `M${pt(L[0])}`;
  for (let i = 1; i < n; i++) d += `L${pt(L[i])}`;
  d += cap(pts[n - 1], tans[n - 1], -90, 90, rl1, rr1);
  for (let i = n - 1; i >= 0; i--) d += `L${pt(R[i])}`;
  d += cap(pts[0], tans[0], 90, 270, rr0, rl0);
  return d + 'Z';
}

function line(a: V, b: V, steps = 6): V[] {
  return Array.from({ length: steps + 1 }, (_, i) => lerpV(a, b, i / steps));
}

function quad(a: V, c: V, b: V, steps = 10): V[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });
}

const circle = (c: V, r: number) => `M${f1(c[0] - r)} ${f1(c[1])}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;

// Profils (côté gauche de la direction, côté droit). Jambes : gauche = avant ; buste : gauche = dos.
const P_THIGH: Profile = [
  [0, 7.4, 7.6],
  [0.45, 6.4, 6.6],
  [1, 4.7, 4.7],
];
const P_SHIN: Profile = [
  [0, 4.6, 4.6],
  [0.28, 4.3, 5.8],
  [1, 2.8, 2.9],
];
const P_FOOT: Profile = [
  [0, 2.9, 2.9],
  [1, 1.9, 1.9],
];
const P_UPPER: Profile = [
  [0, 4.6, 4.6],
  [0.4, 4.1, 4.1],
  [1, 3.3, 3.3],
];
const P_FORE: Profile = [
  [0, 3.4, 3.4],
  [0.3, 3.6, 3.5],
  [1, 2.4, 2.4],
];
const P_TORSO_SIDE: Profile = [
  [0, 9.6, 7.6],
  [0.38, 7.2, 7.6],
  [0.74, 8.6, 9.8],
  [1, 8.2, 7.2],
];
const P_TORSO_FRONT: Profile = [
  [0, 9.8, 9.8],
  [0.42, 8.6, 8.6],
  [0.8, 11.8, 11.8],
  [1, 11.4, 11.4],
];

export type ShapeClass = 'far' | 'body' | 'near' | 'zone' | 'prop' | 'prop-fill' | 'mat' | 'band' | 'gear';

export interface Shape {
  key: string;
  cls: ShapeClass;
  d: string;
}

function limbShapes(f: Frame, side: Side, kind: 'leg' | 'arm'): string[] {
  if (kind === 'leg') {
    const th = f.seg[`thigh${side}`];
    const sh = f.seg[`shin${side}`];
    const fo = f.foot[side];
    const fd = dir(fo.angle);
    const fp = perp(fd);
    const heel = add(fo.ankle, add(mul(fd, -1.5), mul(fp, -1.6)));
    const toe = add(fo.ankle, add(mul(fd, 9.6), mul(fp, -2.2)));
    return [tube(line(th.from, th.to), P_THIGH), tube(line(sh.from, sh.to), P_SHIN), tube(line(heel, toe, 3), P_FOOT)];
  }
  const up = f.seg[`upper${side}`];
  const fo = f.seg[`fore${side}`];
  const h = f.hand[side];
  return [tube(line(up.from, up.to), P_UPPER), tube(line(fo.from, fo.to), P_FORE), circle(add(h.wrist, mul(dir(h.angle), 2.6)), 2.9)];
}

function torsoShape(f: Frame): string {
  const pr = f.view === 'side' ? P_TORSO_SIDE : P_TORSO_FRONT;
  return tube(quad(f.root, f.ctrl, f.shoulder, 10), pr);
}

/** Zone musculaire : une bande lumineuse posée sur le segment. */
function zoneShapes(f: Frame, z: Zone): string[] {
  const sides: Side[] = z.side === 'both' ? ['N', 'F'] : [z.side ?? 'N'];
  const out: string[] = [];
  const front = f.view !== 'side';
  const band = (from: V, to: V, a: number, b: number, off: number, r0: number, r1: number) => {
    const d = sub(to, from);
    const n = perp(mul(d, 1 / (len(d) || 1)));
    const p0 = add(add(from, mul(d, a)), mul(n, front ? 0 : off));
    const p1 = add(add(from, mul(d, b)), mul(n, front ? 0 : off));
    return tube(line(p0, p1, 4), [
      [0, r0, r0],
      [0.5, Math.max(r0, r1) * 1.05, Math.max(r0, r1) * 1.05],
      [1, r1, r1],
    ]);
  };
  const torsoBand = (a: number, b: number, off: number, r: number) => {
    const pts = quad(f.root, f.ctrl, f.shoulder, 10);
    const n = pts.length - 1;
    const slice = pts.slice(Math.round(a * n), Math.round(b * n) + 1);
    const shifted = slice.map((p, i) => {
      const q = slice[Math.min(slice.length - 1, i + 1)];
      const o = slice[Math.max(0, i - 1)];
      const t = sub(q, o);
      return add(p, mul(perp(mul(t, 1 / (len(t) || 1))), front ? 0 : off));
    });
    return tube(shifted, [
      [0, r * 0.75, r * 0.75],
      [0.5, r, r],
      [1, r * 0.75, r * 0.75],
    ]);
  };
  for (const s of sides) {
    const th = f.seg[`thigh${s}`];
    const sh = f.seg[`shin${s}`];
    switch (z.m) {
      case 'quadriceps':
        out.push(band(th.from, th.to, 0.16, 0.82, 2.6, 3.6, 2.6));
        break;
      case 'ischios':
        out.push(band(th.from, th.to, 0.16, 0.84, -2.6, 3.6, 2.6));
        break;
      case 'adducteurs':
        out.push(band(th.from, th.to, 0.1, 0.68, 0, 4, 2.8));
        break;
      case 'mollets':
        out.push(band(sh.from, sh.to, 0.12, 0.58, -2, 3.4, 2.2));
        break;
      case 'chevilles':
        out.push(circle(f.j[`ankle${s}`], 4.4));
        break;
      case 'hanches':
        out.push(circle(f.j[`hip${s}`], f.view === 'side' ? 6.2 : 5.2));
        break;
      case 'psoas':
        out.push(band(th.from, th.to, -0.05, 0.42, 2.6, 3.4, 2.4));
        break;
    }
  }
  switch (z.m) {
    case 'fessiers':
      out.push(torsoBand(0, 0.22, 3.6, 5));
      break;
    case 'abdos':
      out.push(torsoBand(0.18, 0.62, -3, 4.4));
      break;
    case 'tronc':
      out.push(torsoBand(0.12, 0.7, 0, 5.4));
      break;
    case 'lombaires':
      out.push(torsoBand(0.06, 0.42, 3.4, 4.2));
      break;
    case 'dos':
      out.push(torsoBand(0.5, 0.92, 3.4, 4.6));
      break;
    case 'colonne':
      out.push(torsoBand(0.05, 0.95, 4.6, 2.6));
      break;
    case 'thoracique':
      out.push(torsoBand(0.5, 0.95, 0, 5.6));
      break;
    case 'respiration':
      out.push(torsoBand(0.45, 0.85, -2.4, 5.6));
      break;
  }
  return out;
}

/* ---- Matériel ---- */

const rect = (x: number, y: number, w: number, h: number, r = 1.5) =>
  `M${f1(x + r)} ${f1(y)}h${f1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f1(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f1(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${f1(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** Matériel fixe, dessiné derrière l'athlète. Renvoie [trait, remplissage]. */
function staticProp(p: Prop): { stroke: string; fill?: string; mat?: boolean } | null {
  switch (p.t) {
    case 'chair': {
      const s = p.seat ?? 34;
      const w = 30;
      const x = p.x;
      const back = p.flip ? x : x + w;
      const backrest = p.bench ? '' : `M${f1(back + (p.flip ? 1.5 : -1.5))} ${-s - 3}V${-s - 30}`;
      return {
        fill: rect(x, -s - 3, w, 5, 1.6),
        stroke: `M${f1(x + 2.5)} ${-s + 2}V0M${f1(x + w - 2.5)} ${-s + 2}V0${backrest}`,
      };
    }
    case 'wall': {
      const h = p.h ?? 150;
      let hatch = '';
      for (let y = -h + 6; y < 0; y += 9) hatch += `M${f1(p.x)} ${y}l7 -7`;
      return { stroke: `M${f1(p.x)} 0V${-h}${hatch}` };
    }
    case 'step':
      return { fill: rect(p.x, -p.h, p.w, p.h, 2), stroke: '' };
    case 'sofa':
      return {
        fill: `${rect(p.x, -24, p.w, 14, 3)}${rect(p.x, -48, 10, 38, 3)}`,
        stroke: `M${f1(p.x + 4)} -10V0M${f1(p.x + p.w - 4)} -10V0`,
      };
    case 'roller':
      return { fill: circle([p.x, -7], 7), stroke: `${circle([p.x, -7], 2.6)}` };
    case 'bike': {
      const x = p.x;
      return {
        fill: `${circle([x + 30, -24], 15)}${rect(x - 9, -63, 16, 4, 2)}`,
        stroke: `M${x - 20} -1H${x + 46}M${x - 8} -1L${x} -36L${x + 30} -24M${x} -36L${x - 1} -60M${x + 30} -24L${x + 34} -66L${x + 26} -78h-8M${x} -36L${x + 34} -60${circle([x + 1, -30], 2.4)}`,
      };
    }
    case 'mat':
      return { fill: rect(p.x, p.y, p.w, p.h, 10), stroke: '', mat: true };
    default:
      return null;
  }
}

function dynamicProps(f: Frame, props: Prop[]): Shape[] {
  const out: Shape[] = [];
  props.forEach((p, i) => {
    if (p.t === 'band') {
      const a = typeof p.from === 'string' ? f.j[p.from] : pointOn(f, p.from);
      const b = typeof p.to === 'string' ? f.j[p.to] : pointOn(f, p.to);
      out.push({ key: `band${i}`, cls: 'band', d: `M${pt(a)}L${pt(b)}` });
    } else if (p.t === 'loop') {
      const s = f.seg[p.on];
      const d = sub(s.to, s.from);
      const u = mul(d, 1 / (len(d) || 1));
      const c = add(s.from, mul(d, p.at));
      const n = perp(u);
      const r = 7.6;
      out.push({ key: `loop${i}`, cls: 'band', d: `M${pt(add(add(c, mul(n, r)), mul(u, -1.4)))}L${pt(add(add(c, mul(n, -r)), mul(u, 1.4)))}` });
    } else if (p.t === 'dumbbell') {
      const side = p.at === 'handN' ? 'N' : 'F';
      const h = f.hand[side];
      const c = add(h.wrist, mul(dir(h.angle), 2.8));
      const ax = perp(dir(h.angle));
      const bar = tube(line(add(c, mul(ax, -5.6)), add(c, mul(ax, 5.6)), 2), [
        [0, 1.2, 1.2],
        [1, 1.2, 1.2],
      ]);
      const plate = (k: number) =>
        tube(line(add(c, mul(ax, k - 1.4)), add(c, mul(ax, k + 1.4)), 2), [
          [0, 3.4, 3.4],
          [1, 3.4, 3.4],
        ]);
      out.push({ key: `db${i}`, cls: side === 'N' ? 'gear' : 'far', d: bar + plate(-5.6) + plate(5.6) });
    }
  });
  return out;
}

/** Toutes les formes d'une frame, dans l'ordre de peinture. Le nombre et l'ordre restent constants pour un même visuel. */
export function drawFrame(rig: Rig, f: Frame): Shape[] {
  const vis = rig.vis;
  const out: Shape[] = [];
  const farCls: ShapeClass = f.view === 'side' ? 'far' : 'body';
  limbShapes(f, 'F', 'arm').forEach((d, i) => out.push({ key: `aF${i}`, cls: farCls, d }));
  limbShapes(f, 'F', 'leg').forEach((d, i) => out.push({ key: `lF${i}`, cls: farCls, d }));
  out.push({ key: 'torso', cls: 'body', d: torsoShape(f) });
  out.push({ key: 'head', cls: 'body', d: circle(f.head, BODY.head) });
  limbShapes(f, 'N', 'leg').forEach((d, i) => out.push({ key: `lN${i}`, cls: 'near', d }));
  limbShapes(f, 'N', 'arm').forEach((d, i) => out.push({ key: `aN${i}`, cls: 'near', d }));
  vis.zones.forEach((z, zi) => zoneShapes(f, z).forEach((d, i) => out.push({ key: `z${zi}-${i}`, cls: 'zone', d })));
  out.push(...dynamicProps(f, vis.props ?? []));
  return out;
}

/** Silhouette d'une frame en une seule forme (fantôme de la position de départ). */
export function ghostPath(rig: Rig, f: Frame): string {
  return drawFrame(rig, f)
    .filter((s) => s.cls === 'far' || s.cls === 'body' || s.cls === 'near')
    .map((s) => s.d)
    .join('');
}

export function staticShapes(rig: Rig): Shape[] {
  const out: Shape[] = [];
  (rig.vis.props ?? []).forEach((p, i) => {
    const s = staticProp(p);
    if (!s) return;
    if (s.fill) out.push({ key: `pf${i}`, cls: s.mat ? 'mat' : 'prop-fill', d: s.fill });
    if (s.stroke) out.push({ key: `ps${i}`, cls: 'prop', d: s.stroke });
  });
  return out;
}

/** Trajectoire de l'articulation suivie entre la 1re position et la position clé. */
export function trackPath(rig: Rig): string | null {
  const j = rig.vis.track;
  if (!j || rig.states.length < 2) return null;
  const key = rig.vis.key ?? rig.states.length - 1;
  const pts: V[] = [];
  for (let i = 0; i <= 24; i++) pts.push(frameBetween(rig, 0, key, i / 24).j[j]);
  // on coupe un peu les extrémités pour ne pas recouvrir les articulations
  const a = pts[2];
  const b = pts[pts.length - 3];
  if (len(sub(b, a)) < 6) return null;
  const body = pts.slice(2, pts.length - 2);
  let d = `M${pt(body[0])}`;
  for (const p of body.slice(1)) d += `L${pt(p)}`;
  // pointe de flèche
  const end = body[body.length - 1];
  const prev = body[body.length - 3] ?? body[0];
  const ang = angOf(sub(end, prev));
  const h1 = add(end, mul(dir(ang + 150), 4.6));
  const h2 = add(end, mul(dir(ang - 150), 4.6));
  return `${d}M${pt(h1)}L${pt(end)}L${pt(h2)}`;
}

/** Cadre : englobe tout le mouvement et le matériel, au format 4:3. */
export function viewBoxOf(rig: Rig, tight = false): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const grow = (p: V, r: number) => {
    x0 = Math.min(x0, p[0] - r);
    y0 = Math.min(y0, p[1] - r);
    x1 = Math.max(x1, p[0] + r);
    y1 = Math.max(y1, p[1] + r);
  };
  const samples = Math.max(40, rig.steps.length * 12);
  for (let i = 0; i < samples; i++) {
    const f = frameAt(rig, (rig.total * i) / samples);
    for (const [k, p] of Object.entries(f.j)) grow(p, k === 'head' ? BODY.head + 1 : 9);
  }
  for (const p of rig.vis.props ?? []) {
    if (p.t === 'chair') {
      grow([p.x, -(p.seat ?? 34) - 30], 2);
      grow([p.x + 30, 0], 2);
    } else if (p.t === 'wall') grow([p.x, -40], 3);
    else if (p.t === 'step') {
      grow([p.x, -p.h], 1);
      grow([p.x + p.w, 0], 1);
    } else if (p.t === 'sofa') {
      grow([p.x, -48], 1);
      grow([p.x + p.w, 0], 1);
    } else if (p.t === 'roller') grow([p.x, -7], 8);
    else if (p.t === 'bike') {
      grow([p.x - 20, -80], 1);
      grow([p.x + 46, 0], 1);
    } else if (p.t === 'mat') {
      grow([p.x, p.y], 1);
      grow([p.x + p.w, p.y + p.h], 1);
    }
  }
  if (!rig.vis.noGround) y1 = Math.max(y1, 0);
  // vignette : cadrage serré sur le mouvement
  const pad = tight ? 5 : 10;
  x0 -= pad;
  x1 += pad;
  y0 -= pad;
  y1 += rig.vis.noGround ? pad : tight ? 6 : 12;
  let w = x1 - x0;
  let h = y1 - y0;
  const minW = tight ? 96 : 168;
  if (w < minW) {
    x0 -= (minW - w) / 2;
    w = minW;
  }
  const ratio = 4 / 3;
  if (w / h < ratio) {
    const nw = h * ratio;
    x0 -= (nw - w) / 2;
    w = nw;
  } else {
    const nh = w / ratio;
    // le sol reste en bas du cadre : on ajoute la hauteur au-dessus
    y0 -= nh - h;
    h = nh;
  }
  return [x0, y0, w, h];
}
