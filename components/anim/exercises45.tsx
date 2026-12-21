// Programme 45 min du préparateur : démonstrations des mouvements qui n'existaient pas
// dans les séances de base (sauts, appuis, épaules, mobilité dynamique…).
// Même repère que exercises.tsx : sol à y = 330, l'athlète regarde vers la droite.
import type { Keyframe, Limb, Pose, Vec } from './rig';
import {
  EDGE,
  INK,
  PALE,
  RAD,
  actPose,
  at,
  dumbbell,
  ease,
  loop,
  mat,
  march,
  nPose,
  sampled,
  standArms,
  type ExerciseAnimDef,
} from './exercises';

const STAND: Pose = {
  root: [200, 179],
  sp: [-89, -90],
  head: -88,
  arms: standArms,
  legs: [{ a: [90, 90] }, { a: [90, 90] }],
  feet: [0, 0],
};
const pose = (over: Partial<Pose>): Pose => ({ ...STAND, ...over });
const band = (a: Vec, b: Vec, w = 3) => <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={INK} strokeWidth={w} strokeLinecap="round" fill="none" />;
const cone = (x: number) => <path d={`M${x - 7} 330 L${x} 314 L${x + 7} 330 Z`} fill="#c9c9ce" />;

// ======================= Sauts et appuis =======================

// ---------- Pogos : petits rebonds sur l'avant du pied, genoux presque tendus
const pogo = (x: number, air: boolean): Pose =>
  pose({
    root: [x, air ? 164 : 181],
    arms: [{ a: [100, 20] }, { a: [96, 20] }],
    legs: air ? [{ a: [90, 90] }, { a: [91, 91] }] : [{ ik: [x + 2, 323], bend: -1 }, { ik: [x - 2, 323], bend: -1 }],
    feet: air ? [55, 55] : [18, 18],
    tension: { calves: air ? 0.7 : 1 },
  });
const pogos: ExerciseAnimDef = {
  period: 0.8,
  targets: ['calves'],
  still: 0.5,
  ground: true,
  frames: loop([{ pose: pogo(200, false) }, { pose: pogo(200, true) }, { pose: pogo(200, false) }], [0, 0.5, 1]),
};
const pogosMulti: ExerciseAnimDef = {
  ...pogos,
  period: 1.8,
  still: 0.25,
  back: () => (
    <g>
      {cone(150)}
      {cone(252)}
    </g>
  ),
  frames: loop(
    [{ pose: pogo(185, false) }, { pose: pogo(200, true) }, { pose: pogo(215, false) }, { pose: pogo(200, true) }, { pose: pogo(185, false) }],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- A-Skip : montée de genou avec petit sautillé sur l'appui
const skip = (p: Pose, hop: boolean): Pose => ({ ...p, root: [p.root[0], hop ? 170 : 179] });
const aSkip: ExerciseAnimDef = {
  period: 1.2,
  targets: ['hipflex:near', 'quads:near', 'calves:near'],
  still: 0.25,
  ground: true,
  frames: loop(
    [
      { pose: actPose('down', 'down') },
      { pose: skip(actPose('knee', 'down'), true) },
      { pose: actPose('down', 'down') },
      { pose: skip(actPose('down', 'knee'), true) },
      { pose: actPose('down', 'down') },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Course : foulée vue de profil (sur place, comme sur un tapis)
const runPose = (lean: number) => (u: number): Pose => {
  const f = u * 2 * Math.PI;
  const leg = (ph: number): Limb => {
    const thigh = 90 - 40 * Math.sin(ph);
    const flex = 12 + 85 * Math.max(0, Math.cos(ph)) ** 1.5;
    return { a: [thigh, thigh + flex] };
  };
  const arm = (ph: number): Limb => {
    const up = 90 + 38 * Math.sin(ph);
    return { a: [up, up - 85] };
  };
  return {
    root: [200, 176 + 3 * Math.cos(2 * f)],
    sp: [lean, lean - 2],
    head: lean + 4,
    arms: [arm(f), arm(f + Math.PI)],
    legs: [leg(f), leg(f + Math.PI)],
    feet: [20 + 25 * Math.max(0, Math.cos(f)), 20 + 25 * Math.max(0, Math.cos(f + Math.PI))],
    tension: { 'quads:near': 0.4 + 0.5 * Math.max(0, Math.sin(f)), 'hams:near': 0.4 + 0.5 * Math.max(0, Math.cos(f)), 'calves:near': 0.6 },
  };
};
const course: ExerciseAnimDef = {
  period: 0.8,
  linear: true,
  targets: ['quads:near', 'hams:near', 'calves:near'],
  still: 0.25,
  ground: true,
  frames: sampled(runPose(-84), 24),
};
const sprint: ExerciseAnimDef = { ...course, period: 0.62, frames: sampled(runPose(-74), 24) };

// ---------- Décélération : deux foulées puis freinage bas, pied avant planté
const runA = runPose(-80)(0.25);
const runB = runPose(-80)(0.75);
const brake: Pose = pose({
  root: [180, 214],
  sp: [-98, -96],
  head: -92,
  arms: [{ a: [55, 0] }, { a: [70, 10] }],
  legs: [
    { ik: [262, 323], bend: -1 },
    { ik: [148, 321], bend: -1 },
  ],
  feet: [0, 25],
  tension: { 'quads:near': 1, glutes: 1, 'hams:near': 0.5 },
});
const deceleration: ExerciseAnimDef = {
  period: 2.4,
  targets: ['quads:near', 'glutes', 'hams:near'],
  still: 0.5,
  ground: true,
  frames: loop([{ pose: runA }, { pose: runB }, { pose: runA }, { pose: brake }, { pose: brake }, { pose: runA }], [0, 0.12, 0.24, 0.42, 0.75, 1]),
};

// ---------- Bonds latéraux (vu de face) : d'une jambe sur l'autre, réception stabilisée
const bound = (x: number, side: 'L' | 'R' | 'air', t: number): Pose => {
  const y = side === 'air' ? 168 : 214;
  const plant = (bx: number): Limb => ({ ik: [bx, 323], bend: side === 'L' ? 1 : -1, s: [0.86, 0.9] });
  return {
    front: true,
    root: [x, y],
    sp: [side === 'L' ? -96 : side === 'R' ? -84 : -90, side === 'L' ? -98 : side === 'R' ? -82 : -90],
    head: -90,
    arms:
      side === 'air'
        ? [{ a: [30, 0] }, { a: [150, 180] }]
        : side === 'L'
          ? [{ a: [40, 80] }, { a: [120, 100] }]
          : [{ a: [60, 80] }, { a: [140, 100] }],
    legs:
      side === 'air'
        ? [{ a: [80, 95] }, { a: [100, 85] }]
        : side === 'L'
          ? [{ ik: [x + 14, 296], bend: -1, s: [0.8, 0.86] }, plant(x - 14)]
          : [plant(x + 14), { ik: [x - 14, 296], bend: 1, s: [0.8, 0.86] }],
    feet: [30, 150],
    tension: { glutes: t, quads: t * 0.8, adductors: t * 0.5 },
  };
};
const lateralBound: ExerciseAnimDef = {
  period: 3.2,
  targets: ['glutes', 'quads'],
  still: 0.3,
  ground: true,
  frames: loop(
    [
      { pose: bound(160, 'L', 1) },
      { pose: bound(200, 'air', 0.4) },
      { pose: bound(240, 'R', 1) },
      { pose: bound(240, 'R', 0.8) },
      { pose: bound(200, 'air', 0.4) },
      { pose: bound(160, 'L', 1) },
      { pose: bound(160, 'L', 0.8) },
    ],
    [0, 0.16, 0.3, 0.5, 0.66, 0.8, 1],
  ),
};

// ---------- Toe taps : la pointe de pied touche vite un repère devant puis derrière, en alternant
const tap = (near: 'f' | 'b' | null, far: 'f' | 'b' | null): Pose =>
  pose({
    root: [200, near || far ? 183 : 181],
    sp: [-84, -86],
    arms: [{ a: [100, 30] }, { a: [80, 20] }],
    legs: [
      near ? { ik: near === 'f' ? [252, 316] : [150, 314], bend: -1 } : { ik: [204, 323], bend: -1 },
      far ? { ik: far === 'f' ? [248, 316] : [146, 314], bend: -1 } : { ik: [198, 323], bend: -1 },
    ],
    feet: [near === 'f' ? 30 : near === 'b' ? 60 : 0, far === 'f' ? 30 : far === 'b' ? 60 : 0],
    tension: { 'calves:near': 0.8, 'quads:near': near ? 0.9 : 0.5 },
  });
const toeTaps: ExerciseAnimDef = {
  period: 1.6,
  targets: ['calves:near', 'quads:near'],
  still: 0.125,
  ground: true,
  back: () => (
    <g>
      {cone(268)}
      {cone(132)}
    </g>
  ),
  frames: loop(
    [
      { pose: tap(null, null) },
      { pose: tap('f', null) },
      { pose: tap(null, null) },
      { pose: tap(null, 'b') },
      { pose: tap(null, null) },
      { pose: tap(null, 'f') },
      { pose: tap(null, null) },
      { pose: tap('b', null) },
      { pose: tap(null, null) },
    ],
    [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
  ),
};

// ---------- Sauts : appel, envol, réception amortie (et retour au départ en fondu pour les sauts vers l'avant)
const crouch = (x: number, arms: [number, number], t: number, single = false): Pose =>
  pose({
    root: [x - 10, 212],
    sp: [-60, -64],
    head: -50,
    arms: [{ a: arms }, { a: [arms[0] + 4, arms[1] + 4] }],
    legs: [{ ik: [x + 6, 323], bend: -1 }, single ? { a: [100, 165] } : { ik: [x + 1, 323], bend: -1 }],
    feet: [0, single ? 120 : 0],
    tension: { quads: t, glutes: t, calves: t * 0.6 },
  });
const flight = (x: number, h: number, single = false): Pose =>
  pose({
    root: [x, 160 - h],
    sp: [-80, -83],
    head: -82,
    arms: [{ a: [-70, -78] }, { a: [-66, -74] }],
    legs: single ? [{ a: [86, 100] }, { a: [100, 165] }] : [{ a: [86, 98] }, { a: [92, 104] }],
    feet: [50, single ? 120 : 55],
    tension: { quads: 0.4, glutes: 0.4, calves: 1 },
  });
const upright = (x: number, single = false): Pose =>
  pose({
    root: [x - 2, 181],
    legs: [{ ik: [x + 4, 323], bend: -1 }, single ? { a: [100, 160] } : { ik: [x - 1, 323], bend: -1 }],
    feet: [0, single ? 120 : 0],
    tension: { quads: 0.3, glutes: 0.3, calves: 0.3 },
  });
const withFade = (p: Pose, fade: number): Pose => ({ ...p, prop: { ...(p.prop ?? {}), fade } });
const jumpTargets = ['quads', 'glutes', 'calves'];
const verticalJump: ExerciseAnimDef = {
  period: 2.6,
  targets: jumpTargets,
  still: 0.42,
  ground: true,
  frames: loop(
    [
      { pose: upright(200) },
      { pose: crouch(200, [125, 115], 0.8) },
      { pose: flight(200, 34) },
      { pose: crouch(200, [40, 20], 1) },
      { pose: crouch(200, [40, 20], 1) },
      { pose: upright(200) },
    ],
    [0, 0.25, 0.42, 0.58, 0.72, 1],
  ),
};
const forwardJump = (from: number, to: number, single: boolean): Keyframe[] =>
  loop(
    [
      { pose: upright(from, single) },
      { pose: crouch(from, [125, 115], 0.8, single) },
      { pose: flight((from + to) / 2, single ? 12 : 22, single) },
      { pose: crouch(to, [40, 20], 1, single) },
      { pose: crouch(to, [40, 20], 1, single) },
      { pose: upright(to, single) },
      { pose: withFade(upright(to, single), 1) },
      { pose: withFade(upright(from, single), 1) },
      { pose: upright(from, single) },
    ],
    [0, 0.18, 0.32, 0.45, 0.62, 0.72, 0.8, 0.86, 1],
  );
const broadJump: ExerciseAnimDef = { period: 3.2, targets: jumpTargets, still: 0.45, ground: true, extent: [110, 100, 300, 330], frames: forwardJump(140, 255, false) };
const hopStick: ExerciseAnimDef = {
  period: 3,
  targets: ['quads:near', 'glutes', 'calves:near'],
  still: 0.5,
  ground: true,
  extent: [130, 100, 290, 330],
  frames: forwardJump(160, 240, true),
};
const BOX_TOP = 262;
const dropLanding: ExerciseAnimDef = {
  period: 3.2,
  targets: jumpTargets,
  still: 0.45,
  ground: true,
  extent: [70, 60, 290, 330],
  back: () => <rect x={80} y={BOX_TOP} width={88} height={330 - BOX_TOP} rx={4} fill={PALE} stroke={EDGE} />,
  frames: loop(
    [
      { pose: pose({ root: [128, BOX_TOP - 151], legs: [{ a: [90, 90] }, { a: [90, 90] }], tension: { quads: 0.3 } }) },
      { pose: pose({ root: [150, BOX_TOP - 148], legs: [{ a: [70, 95] }, { a: [90, 90] }], sp: [-84, -86], tension: { quads: 0.3 } }) },
      { pose: flight(195, 10) },
      { pose: crouch(232, [40, 20], 1) },
      { pose: crouch(232, [40, 20], 1) },
      { pose: upright(232) },
      { pose: withFade(upright(232), 1) },
      { pose: withFade(pose({ root: [128, BOX_TOP - 151], legs: [{ a: [90, 90] }, { a: [90, 90] }] }), 1) },
      { pose: pose({ root: [128, BOX_TOP - 151], legs: [{ a: [90, 90] }, { a: [90, 90] }], tension: { quads: 0.3 } }) },
    ],
    [0, 0.12, 0.26, 0.38, 0.56, 0.68, 0.78, 0.86, 1],
  ),
};

// ======================= Membres inférieurs =======================

// ---------- Pont fessier : variantes du préparateur (sans matériel, haltère ou élastique sur le bassin, levier long, walkout)
const bridge = (up: number, feetX: number, lift: number, single = false): Pose => {
  const root: Vec = [220 + 5 * up, 312 - lift * up];
  const sh: Vec = [128, 312];
  const a = Math.atan2(sh[1] - root[1], sh[0] - root[0]) / RAD;
  const straight = feetX > 320;
  return {
    root,
    sp: [a, a + 1],
    head: 186 - 2 * up,
    arms: [
      { ik: [225, 324], bend: 1 },
      { ik: [220, 324], bend: 1 },
    ],
    legs: single
      ? [{ a: [-40 + 18 * up, -40 + 18 * up] }, { ik: [feetX - 2, 322], bend: -1 }]
      : [
          { ik: [feetX, 322], bend: -1 },
          { ik: [feetX - 4, 322], bend: -1 },
        ],
    feet: single ? [-125 + 18 * up, 0] : straight ? [-70, -70] : [0, 0],
    tension: { glutes: 0.3 + 0.7 * up, hams: (straight ? 0.5 : 0.3) + (straight ? 0.5 : 0.3) * up },
  };
};
const bridgeLoop = (feetX: number, lift: number) =>
  loop([{ pose: bridge(0, feetX, lift) }, { pose: bridge(1, feetX, lift) }, { pose: bridge(1, feetX, lift) }, { pose: bridge(0, feetX, lift) }], [0, 0.3, 0.65, 1]);
const pont: ExerciseAnimDef = { period: 4, targets: ['glutes', 'hams'], still: 0.45, ground: true, back: () => mat(40, 360), frames: bridgeLoop(300, 48) };
const pontHaltere: ExerciseAnimDef = { ...pont, front: (sk) => dumbbell([sk.hip[0], sk.hip[1] - 20]) };
const pontBassin: ExerciseAnimDef = {
  ...pont,
  front: (sk) => <path d={`M${sk.hip[0] - 34} 328 Q${sk.hip[0]} ${sk.hip[1] - 46} ${sk.hip[0] + 34} 328`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />,
};
const longLever: ExerciseAnimDef = { ...pont, period: 4.5, frames: bridgeLoop(346, 30) };
const walkout: ExerciseAnimDef = {
  ...pont,
  period: 5,
  still: 0.5,
  frames: loop(
    [
      { pose: bridge(1, 300, 48) },
      { pose: bridge(1, 324, 40) },
      { pose: bridge(1, 346, 30) },
      { pose: bridge(1, 324, 40) },
      { pose: bridge(1, 300, 48) },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Soulevé de terre sur une jambe : bascule du buste, la jambe libre s'aligne derrière
const rdl = (k: number): Pose =>
  pose({
    root: [200 - 6 * k, 180 + 5 * k],
    sp: [-89 + 83 * k, -90 + 82 * k],
    head: -88 + 86 * k,
    arms: [{ a: [92 - 2 * k, 90] }, { a: [88, 90] }],
    legs: [{ ik: [205, 323], bend: -1 }, { a: [90 + 86 * k, 90 + 88 * k] }],
    feet: [0, 90 * k],
    tension: { 'hams:near': 0.3 + 0.7 * k, glutes: 0.3 + 0.7 * k },
  });
const rdlFrames = loop([{ pose: rdl(0) }, { pose: rdl(1) }, { pose: rdl(1) }, { pose: rdl(0) }], [0, 0.42, 0.55, 1]);
const slRDL: ExerciseAnimDef = { period: 4, targets: ['hams:near', 'glutes'], still: 0.5, ground: true, frames: rdlFrames };
const slRDLHaltere: ExerciseAnimDef = { ...slRDL, front: (sk) => dumbbell([sk.arms[0].end[0], sk.arms[0].end[1] + 3]) };
const slRDLElastique: ExerciseAnimDef = { ...slRDL, front: (sk) => band(sk.legs[0].toe, sk.arms[0].end) };

// ---------- Squat sur une jambe (partiel) : la jambe libre devant, le buste penche, les bras équilibrent
const slSquat: ExerciseAnimDef = {
  period: 3.5,
  targets: ['quads:near', 'glutes'],
  still: 0.5,
  ground: true,
  frames: loop(
    [
      { pose: pose({ root: [200, 181], arms: [{ a: [40, 20] }, { a: [44, 24] }], legs: [{ ik: [205, 323], bend: -1 }, { a: [62, 86] }], feet: [0, 20], tension: { 'quads:near': 0.4, glutes: 0.4 } }) },
      {
        pose: pose({
          root: [178, 222],
          sp: [-66, -70],
          head: -60,
          arms: [{ a: [0, -4] }, { a: [4, 0] }],
          legs: [{ ik: [205, 323], bend: -1 }, { a: [38, 60] }],
          feet: [0, 10],
          tension: { 'quads:near': 1, glutes: 1 },
        }),
      },
      { pose: pose({ root: [200, 181], arms: [{ a: [40, 20] }, { a: [44, 24] }], legs: [{ ik: [205, 323], bend: -1 }, { a: [62, 86] }], feet: [0, 20], tension: { 'quads:near': 0.4, glutes: 0.4 } }) },
    ],
    [0, 0.5, 1],
  ),
};

// ---------- Step down : debout sur une marche, l'autre talon descend toucher le sol devant
const STEP_TOP = 270;
const stepPose = (k: number): Pose =>
  pose({
    root: [196 - 14 * k, STEP_TOP - 151 + 34 * k],
    sp: [-88 + 18 * k, -90 + 16 * k],
    head: -86 + 18 * k,
    arms: [{ a: [80 - 60 * k, 70 - 70 * k] }, { a: [84 - 60 * k, 74 - 70 * k] }],
    legs: [{ ik: [200, STEP_TOP - 7], bend: -1 }, k > 0 ? { ik: [266, 318], bend: -1 } : { ik: [214, STEP_TOP - 14], bend: -1 }],
    feet: [0, -15 * k],
    tension: { 'quads:near': 0.3 + 0.7 * k, glutes: 0.3 + 0.6 * k },
  });
const stepDown: ExerciseAnimDef = {
  period: 3.5,
  targets: ['quads:near', 'glutes'],
  still: 0.5,
  ground: true,
  extent: [140, 100, 290, 330],
  back: () => <rect x={150} y={STEP_TOP} width={80} height={330 - STEP_TOP} rx={3} fill="#d9d9dd" stroke="#bdbdc2" />,
  frames: loop([{ pose: stepPose(0) }, { pose: stepPose(0.01) }, { pose: stepPose(1) }, { pose: stepPose(0.01) }, { pose: stepPose(0) }], [0, 0.05, 0.5, 0.95, 1]),
};

// ---------- Montée sur pointe, genou fléchi (soléaire), sur une jambe
const soleus = (k: number): Pose => {
  const fa = 50 * k;
  const ankle = at([229, 326], fa, -24);
  return pose({
    root: [ankle[0] - 15, ankle[1] - 131],
    sp: [-86, -88],
    arms: [{ a: [70, 40] }, { a: [74, 44] }],
    legs: [{ ik: ankle, bend: -1 }, { a: [100, 160] }],
    feet: [fa, 120],
    tension: { 'calves:near': 0.3 + 0.7 * k },
  });
};
const soleusRaise: ExerciseAnimDef = {
  period: 3,
  linear: true,
  targets: ['calves:near'],
  still: 0.4,
  ground: true,
  frames: sampled((u) => soleus(ease(u < 0.4 ? u / 0.4 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5)), 24),
};

// ---------- Équilibre unipodal + reach : la jambe libre va toucher devant puis derrière
const reach = (dir: 'f' | 'b' | null): Pose =>
  pose({
    root: dir ? [dir === 'f' ? 194 : 206, 204] : [200, 183],
    sp: dir === 'f' ? [-78, -80] : dir === 'b' ? [-62, -60] : [-88, -89],
    head: dir === 'b' ? -40 : -86,
    arms: dir === 'b' ? [{ a: [30, 20] }, { a: [26, 16] }] : [{ a: [70, 50] }, { a: [110, 120] }],
    legs: [{ ik: [204, 323], bend: -1 }, dir ? { ik: dir === 'f' ? [272, 316] : [118, 312], bend: -1 } : { a: [100, 150] }],
    feet: [0, dir === 'f' ? 10 : dir === 'b' ? 70 : 110],
    tension: { glutes: dir ? 1 : 0.5, 'quads:near': dir ? 0.9 : 0.4, 'calves:near': 0.6 },
  });
const balanceReach: ExerciseAnimDef = {
  period: 4,
  targets: ['glutes', 'quads:near', 'calves:near'],
  still: 0.25,
  ground: true,
  frames: loop([{ pose: reach(null) }, { pose: reach('f') }, { pose: reach(null) }, { pose: reach('b') }, { pose: reach(null) }], [0, 0.25, 0.5, 0.75, 1]),
};

// ---------- Cossack squat (vu de face) : on descend sur une jambe, l'autre reste tendue
const cossackPose = (side: 'L' | 'R' | null): Pose => {
  const x = side === 'L' ? 166 : side === 'R' ? 254 : 210;
  const y = side ? 268 : 200;
  return {
    front: true,
    root: [x, y],
    sp: [-90, -90],
    head: -90,
    arms: [
      { ik: [x + 4, y - 48], bend: -1 },
      { ik: [x - 4, y - 48], bend: 1 },
    ],
    legs: [
      { ik: [290, 323], bend: -1 },
      { ik: [130, 323], bend: 1 },
    ],
    feet: [side === 'L' ? -40 : 30, side === 'R' ? 220 : 150],
    tension: { adductors: side ? 1 : 0.4, quads: side ? 0.8 : 0.3, glutes: side ? 0.8 : 0.3 },
  };
};
const cossack: ExerciseAnimDef = {
  period: 5,
  targets: ['adductors', 'quads', 'glutes'],
  still: 0.25,
  ground: true,
  frames: loop(
    [{ pose: cossackPose(null) }, { pose: cossackPose('L') }, { pose: cossackPose(null) }, { pose: cossackPose('R') }, { pose: cossackPose(null) }],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};
const cossackHaltere: ExerciseAnimDef = { ...cossack, front: (sk) => dumbbell([(sk.arms[0].end[0] + sk.arms[1].end[0]) / 2, sk.arms[0].end[1] + 8]) };

// ---------- Adduction de hanche sur le côté (vu de face) : la jambe du dessous monte
const sidePose = (k: number): Pose => ({
  front: true,
  root: [190, 306],
  sp: [180, 180],
  head: 182,
  arms: [
    { a: [90, 90], s: [0.6, 0.6] },
    { a: [178, 178] },
  ],
  legs: [
    { a: [22, 92], s: [1, 0.3] },
    { a: [-12 * k, -12 * k] },
  ],
  feet: [90, -90],
  tension: { adductors: 0.3 + 0.7 * k },
});
const sideAdduction: ExerciseAnimDef = {
  period: 3,
  targets: ['adductors'],
  still: 0.5,
  ground: true,
  back: () => mat(40, 360),
  frames: loop([{ pose: sidePose(0) }, { pose: sidePose(1) }, { pose: sidePose(1) }, { pose: sidePose(0) }], [0, 0.4, 0.55, 1]),
};

// ======================= Haut du corps et tronc =======================

// ---------- Rotation externe des épaules (vu de face) : coudes au corps, les avant-bras s'ouvrent vers l'extérieur
const rot = (k: number, s: number, isoBand: boolean): Pose => ({
  front: true,
  root: [200, 179],
  sp: [-90, -90],
  head: -90,
  arms: [
    { a: [92, 180 - 180 * k], s: [1, s] },
    { a: [88, 0 + 180 * k], s: [1, s] },
  ],
  legs: [{ a: [86, 90] }, { a: [94, 90] }],
  feet: [30, 150],
  tension: { shoulder: 0.3 + 0.7 * k, upperback: 0.3 + 0.5 * k },
  prop: { band: isoBand ? 1 : 0 },
});
const shoulderFrames = (out: boolean) => {
  const ks = out ? [0, 0.5, 1, 1, 0.5, 0] : [1, 0.5, 0, 0, 0.5, 1];
  const ss = (k: number) => (k === 0.5 ? 0.22 : k === 0 ? 0.85 : 0.7);
  return loop(
    ks.map((k) => ({ pose: { ...rot(k, ss(k), true), tension: { shoulder: out ? 0.3 + 0.7 * k : 1 - 0.7 * k } } })),
    [0, 0.2, 0.4, 0.6, 0.8, 1],
  );
};
const shoulderExt: ExerciseAnimDef = {
  period: 3.5,
  targets: ['shoulder'],
  still: 0.5,
  ground: true,
  front: (sk) => band(sk.arms[0].end, sk.arms[1].end, 2.5),
  frames: shoulderFrames(true),
};
const shoulderInt: ExerciseAnimDef = { ...shoulderExt, front: undefined, frames: shoulderFrames(false) };

// ---------- Rotation externe allongé sur le côté (vu de face), haltère léger : l'avant-bras monte vers le plafond
const slRot = (k: number, s: number, ang: number): Pose => ({
  front: true,
  root: [196, 306],
  sp: [180, 180],
  head: 182,
  arms: [
    { a: [6, ang], s: [1, s] },
    { a: [178, 178] },
  ],
  legs: [
    { a: [6, 20] },
    { a: [2, 16] },
  ],
  feet: [-80, -80],
  tension: { shoulder: 0.3 + 0.7 * k },
});
const sideLyingRot: ExerciseAnimDef = {
  period: 3.5,
  targets: ['shoulder'],
  still: 0.5,
  ground: true,
  back: () => mat(30, 360),
  front: (sk) => dumbbell(sk.arms[0].end),
  frames: loop(
    [{ pose: slRot(0, 0.9, 90) }, { pose: slRot(0.5, 0.25, 0) }, { pose: slRot(1, 0.9, -90) }, { pose: slRot(1, 0.9, -90) }, { pose: slRot(0.5, 0.25, 0) }, { pose: slRot(0, 0.9, 90) }],
    [0, 0.2, 0.4, 0.55, 0.75, 1],
  ),
};

// ---------- Pompes (et pompes scapulaires) : sur les mains, corps gainé des épaules aux chevilles
const pushPose = (shY: number, t: number): Pose => {
  const sh: Vec = [290, shY];
  const ankle: Vec = [68, 313];
  const a = Math.atan2(sh[1] - ankle[1], sh[0] - ankle[0]) / RAD;
  return {
    root: at(sh, a, -93),
    sp: [a, a],
    head: a + 8,
    arms: [
      { ik: [294, 324], bend: 1 },
      { ik: [290, 324], bend: 1 },
    ],
    legs: [
      { ik: ankle, bend: 1 },
      { ik: [ankle[0] - 2, ankle[1]], bend: 1 },
    ],
    feet: [141, 141],
    tension: { chest: t, abs: 0.6, upperback: 0.3 },
  };
};
const pushup: ExerciseAnimDef = {
  period: 3,
  targets: ['chest', 'abs'],
  still: 0.5,
  ground: true,
  back: () => mat(40, 360),
  frames: loop([{ pose: pushPose(230, 0.4) }, { pose: pushPose(296, 1) }, { pose: pushPose(296, 1) }, { pose: pushPose(230, 0.4) }], [0, 0.45, 0.55, 1]),
};
const scapPushup: ExerciseAnimDef = {
  ...pushup,
  period: 2.4,
  targets: ['upperback', 'chest', 'abs'],
  frames: loop([{ pose: { ...pushPose(232, 0.3), tension: { upperback: 1, chest: 0.3, abs: 0.6 } } }, { pose: { ...pushPose(222, 0.8), tension: { upperback: 0.4, chest: 0.8, abs: 0.6 } } }, { pose: { ...pushPose(232, 0.3), tension: { upperback: 1, chest: 0.3, abs: 0.6 } } }], [0, 0.5, 1]),
};

// ---------- Pallof press (vu de face) : élastique tiré sur le côté, les mains poussent devant sans laisser tourner le buste
const pallofPose = (out: number): Pose => ({
  front: true,
  root: [210, 186],
  sp: [-90, -90],
  head: -90,
  arms: [
    { ik: [212, 128 - 4 * out], bend: -1, s: [1 - 0.55 * out, 1 - 0.55 * out] },
    { ik: [208, 128 - 4 * out], bend: 1, s: [1 - 0.55 * out, 1 - 0.55 * out] },
  ],
  legs: [
    { ik: [236, 323], bend: -1 },
    { ik: [184, 323], bend: 1 },
  ],
  feet: [30, 150],
  tension: { abs: 0.4 + 0.6 * out },
});
const pallof: ExerciseAnimDef = {
  period: 3.5,
  targets: ['abs'],
  still: 0.5,
  ground: true,
  extent: [40, 100, 280, 330],
  back: () => <rect x={44} y={60} width={12} height={270} rx={3} fill={PALE} stroke={EDGE} />,
  front: (sk) => band([56, 128], [(sk.arms[0].end[0] + sk.arms[1].end[0]) / 2, sk.arms[0].end[1]]),
  frames: loop([{ pose: pallofPose(0) }, { pose: pallofPose(1) }, { pose: pallofPose(1) }, { pose: pallofPose(0) }], [0, 0.35, 0.65, 1]),
};

// ---------- Suitcase march : un haltère d'un seul côté, montées de genou, buste droit
const suitcase = (p: Pose): Pose => ({ ...p, arms: [p.arms[0], { a: [90, 90] }], tension: { ...(p.tension ?? {}), abs: 0.9 } });
const suitcaseMarch: ExerciseAnimDef = {
  period: 2,
  targets: ['abs', 'hipflex:near'],
  still: 0.25,
  ground: true,
  back: (sk) => dumbbell([sk.arms[1].end[0], sk.arms[1].end[1] + 3]),
  frames: loop(
    [{ pose: suitcase(march(null)) }, { pose: suitcase(march(true)) }, { pose: suitcase(march(null)) }, { pose: suitcase(march(false)) }, { pose: suitcase(march(null)) }],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};

// ---------- Tirage horizontal auto-résisté : le coude recule, l'autre main freine le poignet
const selfRowPose = (k: number): Pose => {
  const hand: Vec = [270 - 52 * k, 140 + 6 * k];
  return pose({
    root: [198, 181],
    arms: [
      { ik: hand, bend: 1 },
      { ik: [hand[0] + 4, hand[1] + 3], bend: 1 },
    ],
    tension: { upperback: 0.3 + 0.7 * k, 'biceps:near': 0.3 + 0.5 * k },
  });
};
const selfRow: ExerciseAnimDef = {
  period: 3,
  targets: ['upperback', 'biceps:near'],
  still: 0.5,
  ground: true,
  frames: loop([{ pose: selfRowPose(0) }, { pose: selfRowPose(1) }, { pose: selfRowPose(1) }, { pose: selfRowPose(0) }], [0, 0.4, 0.6, 1]),
};

// ======================= Mobilité dynamique =======================

// ---------- Quadrupédie qui recule vers les talons (Knee Flexion Rock, Adductor Rock Back)
const KQ: Vec = [150, 321];
const rockPose = (k: number, adductor: boolean): Pose => {
  const th = -90 - 62 * k;
  const root = at(KQ, th, 74);
  const hand: Vec = [246, 324];
  // épaules au-dessus des mains à quatre pattes, buste à l'horizontale quand les fesses reculent
  const sh: Vec = [hand[0] - 4, 236 + 50 * k];
  const sp = Math.atan2(sh[1] - root[1], sh[0] - root[0]) / RAD;
  const legOut = adductor ? Math.asin(Math.min(1, (322 - root[1]) / 92)) / RAD : 0;
  return {
    root,
    sp: [sp, sp + 4],
    head: sp + 12,
    arms: [
      { ik: hand, bend: 1 },
      { ik: [hand[0] - 6, hand[1] - 1], bend: 1 },
    ],
    legs: adductor ? [{ a: [legOut, legOut], s: [0.64, 0.64] }, { a: [th + 180, 180] }] : [{ a: [th + 180, 180] }, { a: [th + 181, 181] }],
    feet: adductor ? [legOut - 60, 182] : [182, 183],
    tension: adductor ? { 'adductors:near': 0.3 + 0.7 * k, glutes: 0.4 } : { glutes: 0.3 + 0.5 * k, lowback: 0.3 + 0.5 * k, 'quads:near': 0.3 + 0.5 * k },
  };
};
const rockLoop = (adductor: boolean) => loop([{ pose: rockPose(0, adductor) }, { pose: rockPose(1, adductor) }, { pose: rockPose(1, adductor) }, { pose: rockPose(0, adductor) }], [0, 0.4, 0.55, 1]);
const kneeRock: ExerciseAnimDef = { period: 4, targets: ['glutes', 'lowback', 'quads:near'], still: 0.45, ground: true, back: () => mat(40, 300), frames: rockLoop(false) };
const adductorRock: ExerciseAnimDef = { period: 4, targets: ['adductors:near', 'glutes'], still: 0.45, ground: true, back: () => mat(40, 300), frames: rockLoop(true) };

// ---------- Thread the needle (et rotation thoracique à quatre pattes) : le bras passe sous le buste puis s'ouvre vers le plafond
const tnPose = (arm: [number, number], sp1: number, head: number, t: number): Pose => ({
  root: [150, 250],
  sp: [-8, sp1],
  head,
  arms: [{ a: arm }, { ik: [242, 323], bend: 1 }],
  legs: [
    { a: [90, 179] },
    { a: [91, 179] },
  ],
  feet: [172, 172],
  tension: { upperback: t, chest: t * 0.5 },
});
const threadNeedle: ExerciseAnimDef = {
  period: 6,
  targets: ['upperback', 'chest'],
  still: 0.7,
  ground: true,
  back: () => mat(40, 300),
  frames: loop(
    [
      { pose: tnPose([92, 92], -8, 15, 0.3) },
      { pose: tnPose([150, 172], 4, 70, 0.7) },
      { pose: tnPose([150, 172], 4, 70, 0.7) },
      { pose: tnPose([92, 92], -8, 15, 0.3) },
      { pose: tnPose([-95, -95], -14, -60, 1) },
      { pose: tnPose([-95, -95], -14, -60, 1) },
      { pose: tnPose([92, 92], -8, 15, 0.3) },
    ],
    [0, 0.2, 0.32, 0.5, 0.68, 0.82, 1],
  ),
};

// ---------- Rotation thoracique debout (vu de face) : bras à hauteur d'épaules, le buste tourne, le regard suit la main
const twist = (k: number): Pose => ({
  front: true,
  root: [200, 182],
  sp: [-90, -90],
  head: -90 + 8 * k,
  arms: [
    { a: [-4 * k, -4 * k], s: [k >= 0 ? 1 : 0.35, k >= 0 ? 1 : 0.35] },
    { a: [180 - 4 * k, 180 - 4 * k], s: [k <= 0 ? 1 : 0.35, k <= 0 ? 1 : 0.35] },
  ],
  legs: [
    { ik: [224, 323], bend: -1 },
    { ik: [176, 323], bend: 1 },
  ],
  feet: [30, 150],
  tension: { upperback: 0.4 + 0.6 * Math.abs(k), abs: 0.3 + 0.5 * Math.abs(k) },
});
const standingRotation: ExerciseAnimDef = {
  period: 4,
  targets: ['upperback', 'abs'],
  still: 0.25,
  ground: true,
  frames: loop([{ pose: twist(0) }, { pose: twist(1) }, { pose: twist(0) }, { pose: twist(-1) }, { pose: twist(0) }], [0, 0.25, 0.5, 0.75, 1]),
};

// ---------- Open / close the gate (vu de face) : le genou monte devant puis s'ouvre sur le côté
const gatePose = (knee: 'down' | 'front' | 'side', right: boolean): Pose => {
  const lift: Limb = knee === 'front' ? { a: [right ? 70 : 110, 90], s: [0.38, 1] } : knee === 'side' ? { a: [right ? 8 : 172, 90], s: [0.95, 1] } : { a: [86, 90] };
  const rest: Limb = right ? { a: [94, 90] } : { a: [86, 90] };
  return {
    front: true,
    root: [200, knee === 'down' ? 179 : 177],
    sp: [-90, right && knee === 'side' ? -93 : !right && knee === 'side' ? -87 : -90],
    head: -90,
    arms: [
      { ik: [222, 176], bend: -1 },
      { ik: [178, 176], bend: 1 },
    ],
    legs: right ? [lift, { a: [94, 90] }] : [{ a: [86, 90] }, knee === 'down' ? rest : lift],
    feet: [30, 150],
    tension: { glutes: knee === 'side' ? 1 : 0.4, adductors: knee === 'front' ? 0.8 : 0.3, hipflex: knee === 'front' ? 0.9 : 0.3 },
  };
};
const gate: ExerciseAnimDef = {
  period: 5,
  targets: ['glutes', 'adductors', 'hipflex'],
  still: 0.25,
  ground: true,
  frames: loop(
    [
      { pose: gatePose('down', true) },
      { pose: gatePose('front', true) },
      { pose: gatePose('side', true) },
      { pose: gatePose('down', true) },
      { pose: gatePose('front', false) },
      { pose: gatePose('side', false) },
      { pose: gatePose('down', false) },
    ],
    [0, 0.15, 0.32, 0.5, 0.65, 0.82, 1],
  ),
};

// ---------- Leg swings : balancier avant-arrière (main sur un poteau) ou latéral (vu de face)
const swing = (thigh: number, shin: number, t: Record<string, number>): Pose =>
  pose({
    root: [196, 180],
    arms: [{ a: [100, 60] }, { ik: [262, 150], bend: 1 }],
    legs: [{ a: [thigh, shin] }, { ik: [194, 323], bend: -1 }],
    feet: [thigh < 90 ? -10 : 40, 0],
    tension: t,
  });
const legSwingAP: ExerciseAnimDef = {
  period: 2.2,
  targets: ['hams:near', 'hipflex:near'],
  still: 0.25,
  ground: true,
  back: () => <rect x={262} y={60} width={10} height={270} rx={3} fill={PALE} stroke={EDGE} />,
  frames: loop(
    [
      { pose: swing(90, 92, { 'hams:near': 0.3, 'hipflex:near': 0.3 }) },
      { pose: swing(20, 34, { 'hams:near': 1, 'hipflex:near': 0.3 }) },
      { pose: swing(90, 92, { 'hams:near': 0.3, 'hipflex:near': 0.3 }) },
      { pose: swing(134, 150, { 'hams:near': 0.3, 'hipflex:near': 1 }) },
      { pose: swing(90, 92, { 'hams:near': 0.3, 'hipflex:near': 0.3 }) },
    ],
    [0, 0.25, 0.5, 0.75, 1],
  ),
};
const latSwing = (a: number, t: number): Pose => ({
  front: true,
  root: [200, 180],
  sp: [-90, -90],
  head: -90,
  arms: [
    { a: [60, 70] },
    { a: [120, 110] },
  ],
  legs: [{ a: [a, a] }, { ik: [188, 323], bend: 1 }],
  feet: [a - 60, 150],
  tension: { adductors: t, glutes: 1 - t },
});
const legSwingLat: ExerciseAnimDef = {
  period: 2.2,
  targets: ['adductors', 'glutes'],
  still: 0.25,
  ground: true,
  frames: loop([{ pose: latSwing(92, 0.4) }, { pose: latSwing(48, 0.3) }, { pose: latSwing(92, 0.5) }, { pose: latSwing(124, 1) }, { pose: latSwing(92, 0.4) }], [0, 0.25, 0.5, 0.75, 1]),
};

// ---------- Talon-fesse dynamique : on attrape la cheville et on tire le talon vers la fesse, en alternant
const htg = (near: boolean | null): Pose => {
  const kick: Limb = { a: [100, -95] };
  const nearAnk = at(at([200, 179], 100, 74), -95, 70);
  return pose({
    root: [200, 179],
    arms: [near === true ? { ik: [nearAnk[0] + 2, nearAnk[1] + 3], bend: 1 } : { a: [92, 90] }, near === false ? { ik: [nearAnk[0] - 2, nearAnk[1] + 3], bend: 1 } : { a: [88, 90] }],
    legs: [near === true ? kick : { a: [90, 90] }, near === false ? kick : { a: [90, 90] }],
    feet: [near === true ? 170 : 0, near === false ? 170 : 0],
    tension: { 'quads:near': near === true ? 1 : 0.3, 'hipflex:near': near === true ? 0.8 : 0.3 },
  });
};
const heelToGlute: ExerciseAnimDef = {
  period: 4,
  targets: ['quads:near', 'hipflex:near'],
  still: 0.3,
  ground: true,
  frames: loop([{ pose: htg(null) }, { pose: htg(true) }, { pose: htg(true) }, { pose: htg(null) }, { pose: htg(false) }, { pose: htg(false) }, { pose: htg(null) }], [0, 0.15, 0.35, 0.5, 0.65, 0.85, 1]),
};

// ---------- Walking hamstring sweep : talon devant, jambe tendue, on bascule et on balaie le sol des mains
const sweep = (k: number, up: boolean): Pose =>
  pose({
    root: [192 - 8 * k, 181 + 2 * k],
    sp: [-89 + 64 * k, -90 + 56 * k],
    head: -86 + 70 * k,
    arms: up ? [{ a: [-60, -70] }, { a: [-56, -66] }] : [{ a: [92 - 10 * k, 90 - 20 * k] }, { a: [88 - 10 * k, 86 - 20 * k] }],
    legs: [{ ik: [250, 323], bend: 1 }, { ik: [178, 323], bend: -1 }],
    feet: [-60 * Math.max(k, 0.5), 0],
    tension: { 'hams:near': 0.3 + 0.7 * k },
  });
const hamSweep: ExerciseAnimDef = {
  period: 3.6,
  targets: ['hams:near'],
  still: 0.4,
  ground: true,
  frames: loop([{ pose: sweep(0, false) }, { pose: sweep(1, false) }, { pose: sweep(0.6, false) }, { pose: sweep(0, true) }, { pose: sweep(0, false) }], [0, 0.4, 0.55, 0.78, 1]),
};

// ---------- Fente avant + bras au-dessus de la tête (Walking Lunge + Reach / + Rotation)
const lungeReachPose = (k: number): Pose =>
  pose({
    root: [200 + 24 * k, 179 + 72 * k],
    sp: [-89 - 6 * k, -90 - 10 * k],
    head: -86 - 10 * k,
    arms: [{ a: [92 - 186 * k, 90 - 184 * k] }, { a: [88 - 180 * k, 90 - 184 * k] }],
    legs: [{ ik: [206 + 84 * k, 323], bend: -1 }, { ik: [196 - 46 * k, 323 - 13 * k], bend: -1 }],
    feet: [0, 65 * k],
    tension: { 'quads:near': 0.3 + 0.7 * k, glutes: 0.3 + 0.7 * k, 'hipflex:far': 0.3 + 0.7 * k },
  });
const lungeReach: ExerciseAnimDef = {
  period: 4,
  targets: ['quads:near', 'glutes', 'hipflex:far'],
  still: 0.5,
  ground: true,
  frames: loop([{ pose: lungeReachPose(0) }, { pose: lungeReachPose(1) }, { pose: lungeReachPose(1) }, { pose: lungeReachPose(0) }], [0, 0.4, 0.6, 1]),
};

// ---------- Squat-to-stand : mains aux orteils, on descend en squat profond puis on tend les jambes
const sts = (squat: boolean): Pose =>
  pose({
    root: squat ? [176, 284] : [170, 182],
    sp: squat ? [-30, -45] : [22, 36],
    head: squat ? -20 : 50,
    arms: [
      { ik: squat ? [236, 318] : [228, 282], bend: 1 },
      { ik: squat ? [232, 318] : [224, 284], bend: 1 },
    ],
    legs: [
      { ik: [206, 323], bend: -1 },
      { ik: [202, 323], bend: -1 },
    ],
    tension: squat ? { glutes: 0.9, 'hams:near': 0.3, adductors: 0.6 } : { glutes: 0.3, 'hams:near': 1, adductors: 0.3 },
  });
const squatToStand: ExerciseAnimDef = {
  period: 5,
  targets: ['hams:near', 'glutes'],
  still: 0.45,
  ground: true,
  frames: loop([{ pose: sts(false) }, { pose: sts(true) }, { pose: sts(true) }, { pose: sts(false) }, { pose: sts(false) }], [0, 0.35, 0.5, 0.85, 1]),
};

// ---------- Deep squat weight shift (vu de face) : squat profond, le poids passe d'une jambe à l'autre
const dss = (dx: number): Pose => ({
  front: true,
  root: [200 + dx, 262 + Math.abs(dx) * 0.3],
  sp: [-90 - dx * 0.2, -90 - dx * 0.25],
  head: -90,
  arms: [
    { ik: [204 + dx, 218], bend: -1 },
    { ik: [196 + dx, 218], bend: 1 },
  ],
  legs: [
    { ik: [246, 323], bend: -1, s: [0.8, 0.9] },
    { ik: [154, 323], bend: 1, s: [0.8, 0.9] },
  ],
  feet: [40, 140],
  tension: { adductors: 0.6 + Math.abs(dx) / 50, glutes: 0.6 },
});
const deepSquatShift: ExerciseAnimDef = {
  period: 4,
  targets: ['adductors', 'glutes'],
  still: 0.25,
  ground: true,
  frames: loop([{ pose: dss(0) }, { pose: dss(-20) }, { pose: dss(0) }, { pose: dss(20) }, { pose: dss(0) }], [0, 0.25, 0.5, 0.75, 1]),
};

// ---------- Reverse Nordic : à genoux, le corps bascule en arrière d'un bloc
const reverseNordic: ExerciseAnimDef = {
  period: 4,
  targets: ['quads', 'hipflex'],
  still: 0.5,
  ground: true,
  back: () => mat(40, 320),
  frames: loop(
    [
      { pose: { ...nPose(-88, [205, 190], 0.3), arms: [{ a: [70, 10] }, { a: [74, 14] }], tension: { quads: 0.3, hipflex: 0.3 } } },
      { pose: { ...nPose(-116, [205, 190], 1), arms: [{ a: [40, -20] }, { a: [44, -16] }], tension: { quads: 1, hipflex: 0.8 } } },
      { pose: { ...nPose(-116, [205, 190], 1), arms: [{ a: [40, -20] }, { a: [44, -16] }], tension: { quads: 1, hipflex: 0.8 } } },
      { pose: { ...nPose(-88, [205, 190], 0.3), arms: [{ a: [70, 10] }, { a: [74, 14] }], tension: { quads: 0.3, hipflex: 0.3 } } },
    ],
    [0, 0.4, 0.6, 1],
  ),
};

// ---------- Mobilité cheville en fente (sans mur) : genou au sol derrière, le genou avant avance au-dessus des orteils
const anklePose = (k: number): Pose =>
  pose({
    root: [168 + 18 * k, 255 + 3 * k],
    sp: [-88 + 6 * k, -90 + 8 * k],
    head: -84 + 8 * k,
    arms: [
      { onThigh: 0, f: 0.92, off: -8, bend: 1 },
      { onThigh: 0, f: 0.86, off: -6, bend: 1 },
    ],
    legs: [
      { ik: [238, 323], bend: -1 },
      { aim: [150, 322], lower: 180 },
    ],
    feet: [0, 182],
    tension: { 'calves:near': 0.3 + 0.7 * k, 'tibialis:near': 0.2 + 0.3 * k },
  });
const ankleLunge: ExerciseAnimDef = {
  period: 3,
  targets: ['calves:near', 'tibialis:near'],
  still: 0.5,
  ground: true,
  back: () => mat(50, 320),
  frames: loop([{ pose: anklePose(0) }, { pose: anklePose(1) }, { pose: anklePose(1) }, { pose: anklePose(0) }], [0, 0.4, 0.55, 1]),
};

/** Démonstrations ajoutées pour le programme 45 min. */
export const ANIMS_45: Record<string, ExerciseAnimDef> = {
  pogos,
  pogosMulti,
  aSkip,
  course,
  sprint,
  deceleration,
  lateralBound,
  toeTaps,
  verticalJump,
  broadJump,
  hopStick,
  dropLanding,
  pont,
  pontHaltere,
  pontBassin,
  longLever,
  walkout,
  slRDL,
  slRDLHaltere,
  slRDLElastique,
  slSquat,
  stepDown,
  soleusRaise,
  balanceReach,
  cossack,
  cossackHaltere,
  sideAdduction,
  shoulderExt,
  shoulderInt,
  sideLyingRot,
  pushup,
  scapPushup,
  pallof,
  suitcaseMarch,
  selfRow,
  kneeRock,
  adductorRock,
  threadNeedle,
  standingRotation,
  gate,
  legSwingAP,
  legSwingLat,
  heelToGlute,
  hamSweep,
  lungeReach,
  squatToStand,
  deepSquatShift,
  reverseNordic,
  ankleLunge,
};
