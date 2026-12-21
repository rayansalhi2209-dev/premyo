// Séance pilote « Mobilité — Hanches & dos » : positions clés de chaque exercice.
// Sol à y = 330. Vue de profil, sauf quelques mouvements latéraux vus de face (front: true).
import type { ReactNode } from 'react';
import type { Keyframe, Limb, Pose, Skeleton, Vec } from './rig';

export interface ExerciseAnimDef {
  /** durée d'une répétition (s) ; la boucle enchaîne les répétitions */
  period: number;
  frames: Keyframe[];
  /** régions rouges : abs, lowback, chest, upperback, quads, hams, calves, tibialis, glutes, hipflex (« :near » = jambe visible) */
  targets: string[];
  /** vitesse constante (mouvement continu : pédalage) */
  linear?: boolean;
  /** position figée si l'utilisateur réduit les animations (0 → 1) */
  still: number;
  ground?: boolean;
  /** zone des accessoires à garder dans le cadre [x1, y1, x2, y2] */
  extent?: [number, number, number, number];
  /** accessoires dessinés derrière (back) ou devant (front) l'athlète */
  back?: (sk: Skeleton) => ReactNode;
  front?: (sk: Skeleton) => ReactNode;
}

export const G = 330;
export const mat = (x1: number, x2: number) => <rect x={x1} y={G - 2} width={x2 - x1} height={5} rx={2.5} fill="#e2e2e5" />;
export const loop = (frames: Omit<Keyframe, 'at'>[], ats: number[]): Keyframe[] => frames.map((f, i) => ({ ...f, at: ats[i] }));

// ---------- Chat-vache : à quatre pattes, dos enroulé (expire) puis creusé (inspire)
export const cvBase = (sp: [number, number], head: number, tension: Record<string, number>): Pose => ({
  root: [150, 250],
  sp,
  head,
  arms: [
    { ik: [246, 324], bend: 1 },
    { ik: [240, 323], bend: 1 },
  ],
  legs: [
    { a: [90, 179] },
    { a: [91, 179] },
  ],
  feet: [172, 172],
  tension,
});
const chatVache: ExerciseAnimDef = {
  period: 6,
  targets: ['abs', 'lowback', 'upperback'],
  still: 0.25,
  ground: true,
  back: () => mat(40, 290),
  frames: loop(
    [
      { pose: cvBase([-8, -8], 15, { abs: 0.3, lowback: 0.3, upperback: 0.3 }) },
      { pose: cvBase([-34, 14], 105, { abs: 1, lowback: 0.25, upperback: 0.3 }) },
      { pose: cvBase([-8, -8], 15, { abs: 0.3, lowback: 0.3, upperback: 0.3 }) },
      { pose: cvBase([14, -30], -35, { abs: 0.2, lowback: 1, upperback: 0.8 }) },
      { pose: cvBase([-8, -8], 15, { abs: 0.3, lowback: 0.3, upperback: 0.3 }) },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Hanche 90/90 : assis, genoux qui basculent d'un côté puis de l'autre, buste droit
const hBase = (near: [number, number], nearS: [number, number], far: [number, number], farS: [number, number], g: number): Pose => ({
  root: [190, 312],
  sp: [-88, -90],
  head: -90,
  arms: [
    { ik: [150, 326], bend: 1 },
    { ik: [156, 325], bend: 1 },
  ],
  legs: [
    { a: near, s: nearS },
    { a: far, s: farS },
  ],
  feet: [0, 0],
  tension: { glutes: g, hipflex: g * 0.6 },
});
const hanche9090: ExerciseAnimDef = {
  period: 5,
  targets: ['glutes', 'hipflex'],
  still: 0.25,
  ground: true,
  back: () => mat(60, 340),
  frames: loop(
    [
      { pose: hBase([-42, 62], [1, 1], [-38, 66], [1, 1], 0.3) },
      { pose: hBase([-6, 40], [0.62, 0.95], [-14, 100], [0.85, 0.6], 1) },
      { pose: hBase([-42, 62], [1, 1], [-38, 66], [1, 1], 0.3) },
      { pose: hBase([-16, 110], [0.85, 0.6], [-4, 42], [0.62, 0.95], 1) },
      { pose: hBase([-42, 62], [1, 1], [-38, 66], [1, 1], 0.3) },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Étirement psoas en fente : genou arrière au sol, bassin poussé vers l'avant, bras levé
const fBase = (root: [number, number], sp: [number, number], arm: [number, number], t: number): Pose => ({
  root,
  sp,
  head: sp[1] + 2,
  arms: [
    { a: arm },
    { ik: [236, 262], bend: 1 },
  ],
  legs: [
    { aim: [150, 322], lower: 180 },
    { ik: [264, 322], bend: -1 },
  ],
  feet: [150, 0],
  tension: { 'hipflex:near': t, 'quads:near': t * 0.7 },
});
const fenteEtirement: ExerciseAnimDef = {
  period: 6,
  targets: ['hipflex:near', 'quads:near'],
  still: 0.5,
  ground: true,
  back: () => mat(50, 320),
  frames: loop(
    [
      { pose: fBase([178, 254], [-90, -91], [-94, -97], 0.35) },
      { pose: fBase([200, 267], [-97, -100], [-106, -110], 1) },
      { pose: fBase([200, 267], [-97, -100], [-106, -110], 1) },
      { pose: fBase([178, 254], [-90, -91], [-94, -97], 0.35) },
    ],
    [0, 0.4, 0.7, 1],
  ),
};

// ---------- Ouverture thoracique : allongé sur le côté (vu de face), genoux pliés vers nous ;
// le bras du dessus passe au-dessus du corps et s'ouvre vers l'arrière, le regard suit la main.
const tBase = (arm: [number, number], s: number, head: number, t: number): Pose => ({
  root: [236, 312],
  sp: [180, 180],
  head,
  arms: [
    { a: arm, s: [s, s] },
    { a: [84, 70], s: [0.42, 0.5] },
  ],
  legs: [
    { a: [62, 8], s: [0.5, 0.9] },
    { a: [56, 2], s: [0.46, 0.9] },
  ],
  feet: [-30, -36],
  tension: { chest: t, upperback: t * 0.6 },
});
const rotationThoracique: ExerciseAnimDef = {
  period: 7,
  targets: ['chest', 'upperback'],
  still: 0.4,
  back: () => <path d="M60 290 L360 290 L380 372 L40 372 Z" fill="#ececee" />,
  frames: loop(
    [
      { pose: tBase([76, 74], 0.62, 182, 0.3) },
      { pose: tBase([-88, -90], 1, 196, 0.7) },
      { pose: tBase([-104, -112], 0.62, 214, 1) },
      { pose: tBase([-104, -112], 0.62, 214, 1) },
      { pose: tBase([-88, -90], 1, 196, 0.7) },
      { pose: tBase([76, 74], 0.62, 182, 0.3) },
    ],
    [0, 0.25, 0.42, 0.6, 0.78, 1],
  ),
};

// ---------- Mobilité chevilles : face au mur, le genou avant va vers le mur, talon au sol
export const WALL = 304;
const chBase = (root: [number, number], sp: [number, number], hand: [number, number], t: number): Pose => ({
  root,
  sp,
  head: sp[1] + 4,
  arms: [
    { ik: hand, bend: 1 },
    { ik: [hand[0] - 2, hand[1] + 6], bend: 1 },
  ],
  legs: [
    { ik: [268, 323], bend: -1 },
    { ik: [154, 322], bend: -1 },
  ],
  feet: [0, 6],
  tension: { 'calves:near': t, 'tibialis:near': t * 0.4 },
});
const chevilles: ExerciseAnimDef = {
  period: 4,
  targets: ['calves:near', 'tibialis:near'],
  still: 0.5,
  ground: true,
  back: () => <rect x={WALL} y={40} width={40} height={G - 40} fill="#e9e9ec" stroke="#cfcfd3" strokeWidth={1} />,
  frames: loop(
    [
      { pose: chBase([204, 190], [-82, -80], [WALL - 6, 150], 0.3) },
      { pose: chBase([232, 206], [-76, -72], [WALL - 6, 158], 1) },
      { pose: chBase([204, 190], [-82, -80], [WALL - 6, 150], 0.3) },
    ],
    [0, 0.5, 1],
  ),
};

// ---------- Étirement ischios : sur le dos, jambe tendue qui monte (élastique ou mains derrière la cuisse)
const iBase = (leg: number, hands: [number, number], t: number, variant: boolean): Pose => ({
  root: [206, 313],
  sp: variant ? [180, 208] : [180, 180],
  head: 184,
  arms: variant
    ? [
        { onThigh: 0, f: 0.34, off: 12, bend: -1 },
        { onThigh: 0, f: 0.3, off: 10, bend: -1 },
      ]
    : [
        { ik: hands, bend: -1 },
        { ik: [hands[0] - 4, hands[1] + 4], bend: -1 },
      ],
  legs: [
    { a: [leg, leg] },
    { a: [0, 0] },
  ],
  feet: [leg - 95, -80],
  tension: { 'hams:near': t, 'calves:near': t * 0.5 },
});
const ischiosFrames = (variant: boolean) =>
  loop(
    [
      { pose: iBase(variant ? -70 : -40, [150, 262], 0.35, variant) },
      { pose: iBase(variant ? -90 : -82, [142, 254], 1, variant) },
      { pose: iBase(variant ? -90 : -82, [142, 254], 1, variant) },
      { pose: iBase(variant ? -70 : -40, [150, 262], 0.35, variant) },
    ],
    [0, 0.4, 0.7, 1],
  );
const band = (sk: Skeleton) => {
  const foot = sk.legs[0].toe;
  const heel = sk.legs[0].end;
  const sole: [number, number] = [(foot[0] + heel[0]) / 2, (foot[1] + heel[1]) / 2];
  return (
    <g stroke="#2a2a2e" strokeWidth={2.2} strokeLinecap="round" fill="none">
      <path d={`M${sk.arms[0].end[0]} ${sk.arms[0].end[1]} L${sole[0]} ${sole[1] - 2}`} />
      <path d={`M${sk.arms[1].end[0]} ${sk.arms[1].end[1]} L${sole[0] + 3} ${sole[1] + 2}`} />
    </g>
  );
};
const elastiqueIschios: ExerciseAnimDef = {
  period: 6,
  targets: ['hams:near', 'calves:near'],
  still: 0.5,
  ground: true,
  back: () => mat(40, 360),
  front: band,
  frames: ischiosFrames(false),
};
const elastiqueIschiosVariante: ExerciseAnimDef = { ...elastiqueIschios, front: undefined, frames: ischiosFrames(true) };

// ---------- Rouleau quadriceps : face au sol sur les avant-bras, va-et-vient de la hanche au genou
const ROLLER: [number, number] = [140, 314];
const rBase = (x: number, t: number): Pose => {
  const root: [number, number] = [x, 291];
  return {
    root,
    sp: [-7, -6],
    head: -4,
    arms: [
      { ik: [x + 146, 322], bend: 1 },
      { ik: [x + 140, 321], bend: 1 },
    ],
    legs: [
      { a: [181, 158 + (x - 150) * 0.25] },
      { a: [182, 160 + (x - 150) * 0.25] },
    ],
    feet: [118, 120],
    tension: { quads: t },
  };
};
const rouleauQuadri: ExerciseAnimDef = {
  period: 5,
  targets: ['quads'],
  still: 0.5,
  ground: true,
  back: () => mat(20, 360),
  front: () => (
    <g>
      <circle cx={ROLLER[0]} cy={ROLLER[1]} r={15} fill="#2b2b2f" />
      <circle cx={ROLLER[0]} cy={ROLLER[1]} r={9} fill="#3d3d42" />
    </g>
  ),
  frames: loop(
    [{ pose: rBase(156, 0.6) }, { pose: rBase(206, 1) }, { pose: rBase(156, 0.6) }],
    [0, 0.5, 1],
  ),
};

// ---------- Respiration : allongé, jambes surélevées sur un banc, le ventre se gonfle (4 s) puis se vide (6 s)
const resp = (belly: number, t: number): Pose => ({
  root: [214, 313],
  sp: [180, 180],
  head: 184,
  arms: [
    { ik: [192, 296 - (belly - 1) * 18], bend: 1 },
    { ik: [198, 298 - (belly - 1) * 18], bend: 1 },
  ],
  legs: [
    { a: [-90, 0] },
    { a: [-88, 2] },
  ],
  feet: [-90, -88],
  belly,
  tension: { abs: t },
});
const respiration: ExerciseAnimDef = {
  period: 10,
  targets: ['abs'],
  still: 0.4,
  ground: true,
  back: () => (
    <g>
      {mat(40, 360)}
      <rect x={226} y={246} width={90} height={G - 246} rx={6} fill="#e4e4e7" stroke="#cfcfd3" />
    </g>
  ),
  frames: loop([{ pose: resp(1, 0.25) }, { pose: resp(1.32, 0.9) }, { pose: resp(1, 0.25) }], [0, 0.4, 1]),
};

// =====================================================================
// Séances 45 min : démonstrations de tous les autres exercices.
// =====================================================================

export const RAD = Math.PI / 180;
export const at = (c: Vec, a: number, r: number): Vec => [c[0] + r * Math.cos(a * RAD), c[1] + r * Math.sin(a * RAD)];
export const ease = (k: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, k)))) / 2;
/** Positions échantillonnées à vitesse constante à partir d'une fonction du temps (mouvements continus). */
export const sampled = (fn: (u: number) => Pose, n = 24): Keyframe[] => Array.from({ length: n + 1 }, (_, i) => ({ at: i / n, pose: fn(i / n) }));
export const INK = '#2b2b2f';
export const FRAME = '#d3d3d8';
export const PALE = '#e4e4e7';
export const EDGE = '#cfcfd3';
/** Haltère tenu en prise neutre, vu de profil : poignée horizontale et deux disques. */
export const dumbbell = (p: Vec) => (
  <g fill={INK}>
    <rect x={p[0] - 13} y={p[1] - 2} width={26} height={4} rx={2} fill="#4a4a50" />
    <rect x={p[0] - 17} y={p[1] - 9} width={7} height={18} rx={2} />
    <rect x={p[0] + 10} y={p[1] - 9} width={7} height={18} rx={2} />
  </g>
);
/** Élastique en travers d'une cuisse, juste au-dessus du genou. */
export const kneeBand = (leg: Skeleton['legs'][number]) => {
  const k = 0.8;
  const c: Vec = [leg.base[0] + (leg.joint[0] - leg.base[0]) * k, leg.base[1] + (leg.joint[1] - leg.base[1]) * k];
  const a = Math.atan2(leg.joint[1] - leg.base[1], leg.joint[0] - leg.base[0]) / RAD + 90;
  const p1 = at(c, a, 11);
  const p2 = at(c, a + 180, 11);
  return <path d={`M${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
};
export const standArms: [Limb, Limb] = [{ a: [92, 90] }, { a: [88, 90] }];

// ---------- Vélo d'appartement : pédalage souple, vitesse constante
const CRANK: Vec = [220, 290];
const veloPose = (u: number): Pose => {
  const a = u * 360;
  const ped = (o: number): Vec => {
    const p = at(CRANK, a - 90 + o, 22);
    return [p[0] - 12, p[1] - 8];
  };
  const push = (o: number) => Math.max(0, Math.cos((a - 90 + o) * RAD));
  return {
    root: [186, 180],
    sp: [-62, -58],
    head: -22,
    arms: [
      { ik: [285, 140], bend: 1 },
      { ik: [283, 143], bend: 1 },
    ],
    legs: [
      { ik: ped(0), bend: -1 },
      { ik: ped(180), bend: -1 },
    ],
    feet: [18 + 12 * Math.cos((a - 90) * RAD), 18 + 12 * Math.cos((a + 90) * RAD)],
    tension: { 'quads:near': 0.3 + 0.7 * push(0), 'hams:near': 0.3 + 0.5 * push(180), 'calves:near': 0.4 },
    prop: { crank: a },
  };
};
const crankArm = (a: number, o: number, near: boolean) => {
  const p = at(CRANK, a - 90 + o, 22);
  return (
    <g>
      <path d={`M${CRANK[0]} ${CRANK[1]} L${p[0]} ${p[1]}`} stroke={near ? INK : '#5a5a60'} strokeWidth={5} strokeLinecap="round" />
      <rect x={p[0] - 9} y={p[1] - 3} width={18} height={6} rx={2} fill={near ? INK : '#5a5a60'} />
    </g>
  );
};
const velo: ExerciseAnimDef = {
  period: 2,
  linear: true,
  targets: ['quads:near', 'hams:near', 'calves:near'],
  still: 0.1,
  ground: true,
  extent: [130, 120, 320, 330],
  back: (sk) => (
    <g strokeLinecap="round" fill="none">
      <rect x={140} y={322} width={180} height={8} rx={4} fill={PALE} stroke={EDGE} />
      <circle cx={282} cy={282} r={30} fill="#ededf0" stroke={EDGE} strokeWidth={2} />
      <path d={`M194 200 L${CRANK[0]} ${CRANK[1]} L294 322 M${CRANK[0]} ${CRANK[1]} L292 160 L288 140 M196 200 L180 322`} stroke={FRAME} strokeWidth={8} />
      <path d="M276 140 L300 136" stroke={INK} strokeWidth={6} />
      <rect x={170} y={192} width={36} height={8} rx={4} fill={INK} />
      {crankArm(sk.pose.prop?.crank ?? 0, 180, false)}
    </g>
  ),
  front: (sk) => (
    <g>
      <circle cx={CRANK[0]} cy={CRANK[1]} r={7} fill={INK} />
      {crankArm(sk.pose.prop?.crank ?? 0, 0, true)}
    </g>
  ),
  frames: sampled(veloPose, 24),
};

// ---------- Marche active sur place : genoux qui montent, bras qui balancent
export const march = (near: boolean | null): Pose => ({
  root: [200, near === null ? 179 : 177],
  sp: [-89, -90],
  head: -88,
  arms:
    near === null
      ? [{ a: [94, 30] }, { a: [86, 30] }]
      : near
        ? [{ a: [118, 60] }, { a: [62, -8] }]
        : [{ a: [62, -8] }, { a: [118, 60] }],
  legs: [near === true ? { a: [18, 96] } : { a: [90, 90] }, near === false ? { a: [18, 96] } : { a: [90, 90] }],
  feet: [near === true ? 25 : 0, near === false ? 25 : 0],
  tension: { 'hipflex:near': near === true ? 1 : 0.3, 'quads:near': near === true ? 0.8 : 0.4 },
});
const marche: ExerciseAnimDef = {
  period: 1.6,
  targets: ['hipflex:near', 'quads:near'],
  still: 0.25,
  ground: true,
  frames: loop([{ pose: march(null) }, { pose: march(true) }, { pose: march(null) }, { pose: march(false) }, { pose: march(null) }], [0, 0.25, 0.5, 0.75, 1]),
};

// ---------- Auto-massage des quadriceps : assis jambes tendues, les paumes remontent du genou vers la hanche
const massage = (f: number, sp: [number, number], t: number): Pose => ({
  root: [170, 312],
  sp,
  head: sp[1] + 18,
  arms: [
    { onThigh: 0, f, off: -9, bend: 1 },
    { onThigh: 0, f: f - 0.05, off: -6, bend: 1 },
  ],
  legs: [
    { a: [0, 0] },
    { a: [-1, -1] },
  ],
  feet: [-80, -82],
  tension: { quads: t },
});
const autoMassage: ExerciseAnimDef = {
  period: 3,
  targets: ['quads'],
  still: 0.1,
  ground: true,
  back: () => mat(110, 340),
  frames: loop(
    [{ pose: massage(0.9, [-62, -66], 0.5) }, { pose: massage(0.2, [-80, -84], 1) }, { pose: massage(0.9, [-62, -66], 0.5) }],
    [0, 0.6, 1],
  ),
};

// ---------- Rouleau mollets & ischios : assis sur les mains, le rouleau passe du mollet à l'arrière de la cuisse
const RM: Vec = [262, 318];
const rmPose = (x: number, calves: number, hams: number): Pose => {
  const lean = Math.atan2(297 - 293, RM[0] - x) / RAD;
  return {
    root: [x, 293],
    sp: [-145, -140],
    head: -105,
    arms: [
      { ik: [x - 90, 324], bend: -1 },
      { ik: [x - 84, 324], bend: -1 },
    ],
    legs: [
      { a: [lean, lean] },
      { a: [lean - 1, lean - 1] },
    ],
    feet: [-70, -72],
    tension: { 'calves:near': calves, 'hams:near': hams },
  };
};
const rouleauMollets: ExerciseAnimDef = {
  period: 6,
  targets: ['calves:near', 'hams:near'],
  still: 0,
  ground: true,
  back: () => (
    <g>
      {mat(40, 360)}
      <circle cx={RM[0]} cy={RM[1]} r={15} fill={INK} />
      <circle cx={RM[0]} cy={RM[1]} r={9} fill="#3d3d42" />
    </g>
  ),
  frames: loop([{ pose: rmPose(152, 1, 0.3) }, { pose: rmPose(205, 0.3, 1) }, { pose: rmPose(152, 1, 0.3) }], [0, 0.5, 1]),
};

// ---------- Étirement mollets au mur : jambe arrière tendue talon au sol, puis genou légèrement fléchi
const cwPose = (root: Vec, t: number): Pose => ({
  root,
  sp: [-65, -62],
  head: -55,
  arms: [
    { ik: [WALL - 6, 132], bend: 1 },
    { ik: [WALL - 8, 138], bend: 1 },
  ],
  legs: [
    { ik: [120, 323], bend: -1 },
    { ik: [238, 323], bend: -1 },
  ],
  feet: [0, 0],
  tension: { 'calves:near': t },
});
const etirementMollets: ExerciseAnimDef = {
  period: 6,
  targets: ['calves:near'],
  still: 0.4,
  ground: true,
  back: chevilles.back,
  frames: loop(
    [
      { pose: cwPose([198, 203], 0.4) },
      { pose: cwPose([205, 207], 1) },
      { pose: cwPose([205, 207], 1) },
      { pose: cwPose([199, 215], 0.8) },
      { pose: cwPose([199, 215], 0.8) },
      { pose: cwPose([198, 203], 0.4) },
    ],
    [0, 0.25, 0.45, 0.6, 0.8, 1],
  ),
};

// ---------- Nordic hamstring : à genoux, chevilles bloquées, le buste descend d'un bloc, les mains rattrapent
const KNEE: Vec = [150, 321];
export const nPose = (b: number, hand: Vec | null, t: number): Pose => {
  const sh = at(KNEE, b, 167);
  const h: Vec = hand ?? [sh[0] + 40, sh[1] + 30];
  return {
    root: at(KNEE, b, 74),
    sp: [b, b],
    head: b + 8,
    arms: [
      { ik: h, bend: 1 },
      { ik: [h[0] - 4, h[1] + 2], bend: 1 },
    ],
    legs: [
      { a: [b + 180, 180] },
      { a: [b + 180, 181] },
    ],
    feet: [182, 183],
    tension: { hams: t, glutes: t * 0.6 },
  };
};
const nordic: ExerciseAnimDef = {
  period: 6,
  targets: ['hams', 'glutes'],
  still: 0.45,
  ground: true,
  extent: [30, 260, 330, 330],
  back: () => mat(30, 360),
  front: () => (
    <g>
      <rect x={30} y={268} width={84} height={62} rx={10} fill={PALE} stroke={EDGE} />
      <rect x={30} y={268} width={84} height={18} rx={9} fill="#d9d9dd" />
    </g>
  ),
  frames: loop(
    [
      { pose: nPose(-88, null, 0.3) },
      { pose: nPose(-45, [298, 253], 1) },
      { pose: nPose(-25, [318, 322], 0.6) },
      { pose: nPose(-45, [298, 253], 0.8) },
      { pose: nPose(-88, null, 0.3) },
    ],
    [0, 0.45, 0.6, 0.78, 1],
  ),
};

// ---------- Pont fessier : pieds à plat, le bassin monte, tient 2 s en haut
export const brPose = (up: number, t: number, single: boolean): Pose => ({
  root: [220 + 5 * up, 312 - 48 * up],
  sp: [180 - 26 * up, 180 - 25 * up],
  head: 186 - 2 * up,
  arms: [
    { ik: [225, 324], bend: 1 },
    { ik: [220, 324], bend: 1 },
  ],
  legs: single ? [{ a: [-40 + 18 * up, -40 + 18 * up] }, { ik: [298, 322], bend: -1 }] : [{ ik: [300, 322], bend: -1 }, { ik: [296, 322], bend: -1 }],
  feet: single ? [-125 + 18 * up, 0] : [0, 0],
  tension: { glutes: t, hams: t * 0.6 },
});
const bridgeFrames = (single: boolean) =>
  loop(
    [{ pose: brPose(0, 0.3, single) }, { pose: brPose(1, 1, single) }, { pose: brPose(1, 1, single) }, { pose: brPose(0, 0.3, single) }],
    [0, 0.3, 0.65, 1],
  );
const pontElastique: ExerciseAnimDef = {
  period: 4,
  targets: ['glutes', 'hams'],
  still: 0.45,
  ground: true,
  back: () => mat(40, 340),
  front: (sk) => kneeBand(sk.legs[0]),
  frames: bridgeFrames(false),
};
const pontUnilateral: ExerciseAnimDef = { ...pontElastique, front: undefined, frames: bridgeFrames(true) };

// ---------- Copenhague (vu de face) : sur le côté, genou du dessus sur une chaise, le bassin monte et tient
const CS: Vec = [124, 250];
export const cpPose = (th: number, t: number): Pose => {
  const root = at(CS, th, -93);
  return {
    front: true,
    root,
    sp: [th, th],
    head: th,
    arms: [
      { ik: [root[0] + 2, root[1] - 22], bend: -1 },
      { a: [90, 0], s: [1, 0.45] },
    ],
    legs: [
      { aim: [289, 226], lower: 0 },
      { ik: [300, 322], bend: 1 },
    ],
    feet: [0, 20],
    tension: { adductors: t, abs: t * 0.7 },
  };
};
const copenhague: ExerciseAnimDef = {
  period: 5,
  targets: ['adductors', 'abs'],
  still: 0.5,
  ground: true,
  extent: [100, 200, 360, 330],
  back: () => (
    <g>
      {mat(60, 360)}
      <rect x={266} y={242} width={7} height={88} fill={PALE} stroke={EDGE} />
      <rect x={340} y={242} width={7} height={88} fill={PALE} stroke={EDGE} />
      <rect x={258} y={234} width={96} height={10} rx={3} fill={INK} />
    </g>
  ),
  frames: loop([{ pose: cpPose(185, 0.35) }, { pose: cpPose(174, 1) }, { pose: cpPose(174, 1) }, { pose: cpPose(185, 0.35) }], [0, 0.3, 0.75, 1]),
};

// ---------- Fentes arrière : la jambe arrière recule, le genou descend près du sol, buste droit
export const lgPose = (root: Vec, back: Vec, foot: number, t: number, hips: boolean): Pose => ({
  root,
  sp: [-87, -89],
  head: -86,
  arms: hips
    ? [
        { ik: [root[0] + 8, root[1] - 10], bend: 1 },
        { ik: [root[0] + 4, root[1] - 8], bend: 1 },
      ]
    : standArms,
  legs: [
    { ik: [212, 323], bend: -1 },
    { ik: back, bend: -1 },
  ],
  feet: [0, foot],
  tension: { 'quads:near': t, glutes: t, 'hams:near': t * 0.5 },
});
const lungeFrames = (hips: boolean) =>
  loop(
    [
      { pose: lgPose([200, 180], [196, 323], 0, 0.3, hips) },
      { pose: lgPose([185, 200], [130, 305], 40, 0.5, hips) },
      { pose: lgPose([150, 253], [55, 300], 65, 1, hips) },
      { pose: lgPose([150, 253], [55, 300], 65, 1, hips) },
      { pose: lgPose([185, 200], [130, 305], 40, 0.6, hips) },
      { pose: lgPose([200, 180], [196, 323], 0, 0.3, hips) },
    ],
    [0, 0.2, 0.42, 0.52, 0.75, 1],
  );
const fentesHalteres: ExerciseAnimDef = {
  period: 4,
  targets: ['quads:near', 'glutes', 'hams:near'],
  still: 0.47,
  ground: true,
  back: (sk) => dumbbell([sk.arms[1].end[0], sk.arms[1].end[1] + 3]),
  front: (sk) => dumbbell([sk.arms[0].end[0], sk.arms[0].end[1] + 3]),
  frames: lungeFrames(false),
};
const fentesPoidsCorps: ExerciseAnimDef = { ...fentesHalteres, back: undefined, front: undefined, frames: lungeFrames(true) };

// ---------- Équilibre unipodal : sur une jambe, genou souple, petites corrections
const eqPose = (dx: number, t: number): Pose => ({
  root: [200 + dx, 183],
  sp: [-88 - dx * 0.5, -89 - dx * 0.8],
  head: -88 - dx,
  arms: [
    { a: [64 + dx * 3, 56] },
    { a: [112 - dx * 3, 120] },
  ],
  legs: [
    { ik: [202, 323], bend: -1 },
    { a: [25, 100] },
  ],
  feet: [0, 30],
  tension: { 'calves:near': t, glutes: t * 0.8, 'quads:near': t * 0.6 },
});
const equilibre: ExerciseAnimDef = {
  period: 3,
  targets: ['calves:near', 'glutes', 'quads:near'],
  still: 0,
  ground: true,
  frames: loop([{ pose: eqPose(-3, 0.6) }, { pose: eqPose(3, 1) }, { pose: eqPose(-3, 0.6) }], [0, 0.5, 1]),
};

// ---------- Montées sur pointes sur une marche : le talon descend sous la marche, puis monte haut
const TOE: Vec = [240, 289];
export const calfPose = (u: number): Pose => {
  const k = ease(u < 0.35 ? u / 0.35 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5);
  const fa = -25 + 75 * k;
  const ankle = at(TOE, fa, -24);
  return {
    root: [ankle[0] + 2, ankle[1] - 142.5],
    sp: [-89, -90],
    head: -88,
    arms: standArms,
    legs: [
      { ik: ankle, bend: -1 },
      { ik: [ankle[0] - 3, ankle[1]], bend: -1 },
    ],
    feet: [fa, fa],
    tension: { calves: 0.3 + 0.7 * k },
  };
};
const mollets: ExerciseAnimDef = {
  period: 4,
  linear: true,
  targets: ['calves'],
  still: 0.45,
  ground: true,
  extent: [160, 280, 340, 330],
  back: () => (
    <g>
      {mat(120, 360)}
      <rect x={224} y={292} width={110} height={38} rx={3} fill="#d9d9dd" stroke="#bdbdc2" />
    </g>
  ),
  frames: sampled(calfPose, 32),
};

// ---------- Marche latérale (vu de face) : demi-squat, pas chassés vers la droite puis vers la gauche
export const mwPose = (x: number, r: Vec, l: Vec, t: number): Pose => ({
  front: true,
  root: [x, 212],
  sp: [-90, -90],
  head: -90,
  arms: [
    { a: [78, 96] },
    { a: [102, 84] },
  ],
  legs: [
    { ik: r, bend: -1, s: [0.8, 0.86] },
    { ik: l, bend: 1, s: [0.8, 0.86] },
  ],
  feet: [30, 150],
  tension: { glutes: t, quads: t * 0.7 },
});
const walkFrames = loop(
  [
    { pose: mwPose(185, [210, 323], [160, 323], 0.5) },
    { pose: mwPose(192, [240, 311], [160, 323], 0.9) },
    { pose: mwPose(198, [240, 323], [160, 323], 1) },
    { pose: mwPose(210, [240, 323], [190, 313], 0.7) },
    { pose: mwPose(215, [240, 323], [190, 323], 0.5) },
    { pose: mwPose(208, [240, 323], [160, 311], 0.9) },
    { pose: mwPose(202, [240, 323], [160, 323], 1) },
    { pose: mwPose(190, [210, 313], [160, 323], 0.7) },
    { pose: mwPose(185, [210, 323], [160, 323], 0.5) },
  ],
  [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
);
export const ankleBand = (sk: Skeleton) => {
  const a = sk.legs[0].end;
  const b = sk.legs[1].end;
  return <path d={`M${a[0] - 3} ${a[1] - 8} L${b[0] + 3} ${b[1] - 8}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />;
};
const monsterWalk: ExerciseAnimDef = {
  period: 4,
  targets: ['glutes', 'quads'],
  still: 0.25,
  ground: true,
  front: ankleBand,
  frames: walkFrames,
};
const pasChasses: ExerciseAnimDef = { ...monsterWalk, front: undefined, period: 3 };

// ---------- Gainage face : sur les avant-bras, corps aligné (ligne pointillée), on serre et on respire
export const plank = (t: number, belly: number): Pose => ({
  root: [207.5, 288.2],
  sp: [-9.9, -9.9],
  head: 2,
  arms: [
    { a: [90, 0] },
    { a: [91, 2] },
  ],
  legs: [
    { a: [170, 170] },
    { a: [170.5, 170.5] },
  ],
  feet: [141, 141],
  belly,
  tension: { abs: t, glutes: t * 0.8 },
});
const alignLine = (sk: Skeleton) => (
  <path d={`M${sk.legs[0].end[0]} ${sk.legs[0].end[1]} L${sk.shoulder[0]} ${sk.shoulder[1]}`} stroke="#9a9aa0" strokeWidth={1.5} strokeDasharray="5 5" fill="none" />
);
const gainageFace: ExerciseAnimDef = {
  period: 4,
  targets: ['abs', 'glutes'],
  still: 0.5,
  ground: true,
  back: () => mat(40, 360),
  front: alignLine,
  frames: loop([{ pose: plank(0.6, 1) }, { pose: plank(1, 1.06) }, { pose: plank(0.6, 1) }], [0, 0.5, 1]),
};

// ---------- Gainage latéral (vu de face) : sur l'avant-bras, le bassin monte et tient, bras du dessus levé
const SL: Vec = [296, 250];
const SL_HIP = at(SL, -14, -93);
const slPose = (dy: number, t: number): Pose => {
  const root: Vec = [SL_HIP[0], SL_HIP[1] + dy];
  const th = Math.atan2(SL[1] - root[1], SL[0] - root[0]) / RAD;
  return {
    front: true,
    root,
    sp: [th, th],
    head: th,
    arms: [
      { a: [90, 20], s: [1, 0.45] },
      { a: [-95, -95] },
    ],
    legs: [
      { ik: [68.8, 322], bend: 1 },
      { ik: [63.4, 300.6], bend: 1 },
    ],
    feet: [90, 90],
    tension: { abs: t, glutes: t * 0.7 },
  };
};
const gainageLat: ExerciseAnimDef = {
  period: 5,
  targets: ['abs', 'glutes'],
  still: 0.5,
  ground: true,
  back: () => mat(30, 360),
  frames: loop([{ pose: slPose(16, 0.35) }, { pose: slPose(0, 1) }, { pose: slPose(0, 1) }, { pose: slPose(16, 0.35) }], [0, 0.3, 0.75, 1]),
};

// ---------- Dead bug : sur le dos, un bras et la jambe opposée s'allongent, le bas du dos reste au sol
const UP_ARM: [number, number] = [-88, -88];
const UP_LEG: [number, number] = [-90, 0];
export const dbPose = (na: [number, number], fa: [number, number], nl: [number, number], fl: [number, number], t: number): Pose => ({
  root: [214, 313],
  sp: [180, 180],
  head: 184,
  arms: [{ a: na }, { a: fa }],
  legs: [{ a: nl }, { a: fl }],
  feet: [nl[1] - 90, fl[1] - 90],
  tension: { abs: t },
});
const deadBug: ExerciseAnimDef = {
  period: 5,
  targets: ['abs'],
  still: 0.25,
  ground: true,
  back: () => mat(20, 380),
  frames: loop(
    [
      { pose: dbPose(UP_ARM, [-92, -92], UP_LEG, [-90, 2], 0.5) },
      { pose: dbPose([186, 186], [-92, -92], UP_LEG, [-8, -8], 1) },
      { pose: dbPose(UP_ARM, [-92, -92], UP_LEG, [-90, 2], 0.5) },
      { pose: dbPose(UP_ARM, [188, 188], [-8, -8], [-90, 2], 1) },
      { pose: dbPose(UP_ARM, [-92, -92], UP_LEG, [-90, 2], 0.5) },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Rowing haltère : une main sur la chaise, dos plat, le coude monte vers le plafond
export const rowPose = (hand: Vec, t: number): Pose => ({
  root: [168, 192],
  sp: [-6, -8],
  head: 4,
  arms: [
    { ik: hand, bend: 1 },
    { ik: [306, 262], bend: 1 },
  ],
  legs: [
    { ik: [206, 323], bend: -1 },
    { ik: [146, 323], bend: -1 },
  ],
  feet: [0, 0],
  tension: { upperback: t, 'biceps:near': t * 0.7 },
});
const rowHalteres: ExerciseAnimDef = {
  period: 3.5,
  targets: ['upperback', 'biceps:near'],
  still: 0.45,
  ground: true,
  extent: [130, 150, 355, 330],
  back: () => (
    <g>
      <rect x={290} y={273} width={7} height={57} fill={PALE} stroke={EDGE} />
      <rect x={340} y={200} width={7} height={130} fill={PALE} stroke={EDGE} />
      <rect x={284} y={266} width={66} height={8} rx={3} fill={INK} />
    </g>
  ),
  front: (sk) => dumbbell([sk.arms[0].end[0], sk.arms[0].end[1] + 4]),
  frames: loop([{ pose: rowPose([262, 272], 0.3) }, { pose: rowPose([240, 202], 1) }, { pose: rowPose([240, 202], 1) }, { pose: rowPose([262, 272], 0.3) }], [0, 0.4, 0.55, 1]),
};

// ---------- Superman : à plat ventre, bras et jambes décollent du sol, tenir 2 s
const smPose = (k: number): Pose => ({
  root: [196, 312],
  sp: [-4 * k, -13 * k],
  head: -16 * k,
  arms: [
    { a: [-6 - 14 * k, -6 - 16 * k] },
    { a: [-4 - 14 * k, -4 - 16 * k] },
  ],
  legs: [
    { a: [180 + 8 * k, 180 + 9 * k] },
    { a: [180 + 6 * k, 180 + 7 * k] },
  ],
  feet: [175 + 8 * k, 175 + 6 * k],
  tension: { lowback: 0.3 + 0.7 * k, glutes: 0.3 + 0.7 * k, upperback: 0.3 + 0.6 * k },
});
const superman: ExerciseAnimDef = {
  period: 4,
  targets: ['lowback', 'glutes', 'upperback'],
  still: 0.45,
  ground: true,
  back: () => mat(20, 390),
  frames: loop([{ pose: smPose(0) }, { pose: smPose(1) }, { pose: smPose(1) }, { pose: smPose(0) }], [0, 0.35, 0.6, 1]),
};

// ---------- Activation : montées de genoux, puis talons-fesses
export type ActLeg = 'down' | 'knee' | 'kick';
const ACT_LEG: Record<ActLeg, [number, number]> = { down: [90, 90], knee: [-8, 82], kick: [100, -95] };
export const actPose = (near: ActLeg, far: ActLeg): Pose => {
  const moving = near !== 'down' ? 0 : far !== 'down' ? 1 : -1;
  const fwd: [number, number] = [55, -30];
  const bwd: [number, number] = [125, 40];
  const rest: [number, number] = [92, 10];
  return {
    root: [200, moving < 0 ? 179 : 175],
    sp: [-87, -88],
    head: -86,
    arms: moving < 0 ? [{ a: rest }, { a: [88, 10] }] : moving === 0 ? [{ a: bwd }, { a: fwd }] : [{ a: fwd }, { a: bwd }],
    legs: [{ a: ACT_LEG[near] }, { a: ACT_LEG[far] }],
    feet: [near === 'knee' ? 25 : near === 'kick' ? 170 : moving === 1 ? 25 : 0, far === 'knee' ? 25 : far === 'kick' ? 170 : moving === 0 ? 25 : 0],
    tension: {
      'hipflex:near': near === 'knee' ? 1 : 0.3,
      'quads:near': near === 'knee' ? 0.8 : 0.3,
      'hams:near': near === 'kick' ? 1 : 0.3,
      'calves:near': moving === 1 ? 0.9 : 0.4,
    },
  };
};
const activation: ExerciseAnimDef = {
  period: 3.2,
  targets: ['hipflex:near', 'quads:near', 'hams:near', 'calves:near'],
  still: 0.125,
  ground: true,
  frames: loop(
    [
      { pose: actPose('down', 'down') },
      { pose: actPose('knee', 'down') },
      { pose: actPose('down', 'down') },
      { pose: actPose('down', 'knee') },
      { pose: actPose('down', 'down') },
      { pose: actPose('kick', 'down') },
      { pose: actPose('down', 'down') },
      { pose: actPose('down', 'kick') },
      { pose: actPose('down', 'down') },
    ],
    [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
  ),
};

// ---------- Squats dynamiques : descente contrôlée, remontée explosive jusque sur la pointe des pieds
export const sqPose = (root: Vec, sp: [number, number], arm: [number, number], ankle: Vec, foot: number, t: Record<string, number>): Pose => ({
  root,
  sp,
  head: sp[1] + 6,
  arms: [{ a: arm }, { a: [arm[0] + 3, arm[1] + 3] }],
  legs: [
    { ik: ankle, bend: -1 },
    { ik: [ankle[0] - 4, ankle[1]], bend: -1 },
  ],
  feet: [foot, foot],
  tension: t,
});
const SQ_STAND = sqPose([198, 181], [-88, -90], [92, 90], [205, 323], 0, { quads: 0.3, glutes: 0.3, calves: 0.3 });
const squatSaut: ExerciseAnimDef = {
  period: 3,
  targets: ['quads', 'glutes', 'calves'],
  still: 0.45,
  ground: true,
  frames: loop(
    [
      { pose: SQ_STAND },
      { pose: sqPose([160, 252], [-52, -58], [-4, -6], [205, 323], 0, { quads: 1, glutes: 1, calves: 0.4 }) },
      { pose: sqPose([160, 252], [-52, -58], [-4, -6], [205, 323], 0, { quads: 1, glutes: 1, calves: 0.4 }) },
      { pose: sqPose([212, 163], [-88, -90], [-82, -86], [213.6, 304.6], 50, { quads: 0.6, glutes: 0.6, calves: 1 }) },
      { pose: SQ_STAND },
      { pose: SQ_STAND },
    ],
    [0, 0.38, 0.48, 0.62, 0.8, 1],
  ),
};

/** Animations disponibles, par identifiant d'exercice (« :variante » pour la version sans matériel). */
export const EXERCISE_ANIMS: Record<string, ExerciseAnimDef> = {
  chatVache,
  hanche9090,
  fenteEtirement,
  rotationThoracique,
  chevilles,
  elastiqueIschios,
  'elastiqueIschios:variante': elastiqueIschiosVariante,
  rouleauQuadri,
  'rouleauQuadri:variante': autoMassage,
  respiration,
  velo,
  'velo:variante': marche,
  rouleauMollets,
  'rouleauMollets:variante': etirementMollets,
  nordic,
  pontElastique,
  'pontElastique:variante': pontUnilateral,
  copenhague,
  fentesHalteres,
  'fentesHalteres:variante': fentesPoidsCorps,
  equilibre,
  mollets,
  monsterWalk,
  'monsterWalk:variante': pasChasses,
  gainageFace,
  gainageLat,
  deadBug,
  rowHalteres,
  'rowHalteres:variante': superman,
  activation,
  squatSaut,
};
