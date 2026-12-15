// Visuels des exercices PREMYO : positions clés de chaque mouvement, matériel et zones travaillées.
// Repère : sol en y = 0, y négatif vers le haut, angles en degrés (0 = droite, 90 = bas). L'athlète regarde à droite.
// Une variante (exercice remplacé faute de matériel) a pour clé `<id>.v`.

import { BODY, type Pose, type Visual } from './figure';

const ANK = -BODY.ankle; // hauteur de la cheville, pied à plat
const STAND = ANK - BODY.thigh - BODY.shin; // hauteur du bassin debout

/** Vélo : pédalier en (x+1, -30), manivelle de 9. */
function bikePoses(): Pose[] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 * Math.PI) / 180;
    const pedal = (k: number): [number, number] => [1 + 9 * Math.cos(a + k * Math.PI) - 2, -30 + 9 * Math.sin(a + k * Math.PI) - 4];
    return {
      root: [-1, -68],
      torso: -66,
      head: 12,
      legN: { to: pedal(0), end: -4 },
      legF: { to: pedal(1), end: -4 },
      armN: { to: [19, -77], bend: 1 },
    };
  });
}

export const VISUALS: Record<string, Visual> = {
  /* ---------------- Récupération ---------------- */
  velo: {
    poses: bikePoses(),
    loop: 'cycle',
    ease: 'linear',
    move: 190,
    hold: 0,
    zones: [{ m: 'quadriceps', side: 'both' }],
    props: [{ t: 'bike', x: 0 }],
    key: 1,
  },
  'velo.v': {
    poses: [
      {
        root: [0, STAND - 1],
        torso: -90,
        legN: { a: [22, 104], end: 18 },
        legF: { a: [90, 90], end: 0 },
        armN: { a: [116, 66] },
        armF: { a: [64, -10] },
      },
      {
        root: [0, STAND - 1],
        torso: -90,
        legN: { a: [90, 90], end: 0 },
        legF: { a: [22, 104], end: 18 },
        armN: { a: [64, -10] },
        armF: { a: [116, 66] },
      },
    ],
    move: 520,
    hold: 90,
    zones: [{ m: 'quadriceps', side: 'N' }],
    track: 'kneeN',
    key: 0,
  },
  rouleauQuadri: {
    poses: [
      {
        root: [8, -21],
        torso: -10,
        legN: { a: [172, 178], end: 96 },
        armN: { a: [95, 0] },
      },
      {
        root: [30, -21],
        torso: -10,
        legN: { a: [174, 178], end: 96 },
        armN: { a: [95, 0] },
      },
    ],
    move: 1500,
    hold: 150,
    zones: [{ m: 'quadriceps', side: 'N' }],
    props: [{ t: 'roller', x: 0 }],
    track: 'root',
  },
  'rouleauQuadri.v': {
    poses: [
      {
        root: [-2, -35.6],
        torso: -82,
        legN: { a: [0, 90], end: 0 },
        legF: { a: [0, 90], end: 0 },
        armN: { to: { on: 'thighN', at: 0.22, off: 7 } },
        armF: { to: { on: 'thighF', at: 0.22, off: 7 } },
      },
      {
        root: [-2, -35.6],
        torso: -68,
        legN: { a: [0, 90], end: 0 },
        legF: { a: [0, 90], end: 0 },
        armN: { to: { on: 'thighN', at: 0.9, off: 7 } },
        armF: { to: { on: 'thighF', at: 0.9, off: 7 } },
      },
    ],
    move: 900,
    hold: 80,
    zones: [{ m: 'quadriceps', side: 'N' }],
    props: [{ t: 'chair', x: -22, seat: 25, flip: true }],
    track: 'handN',
  },
  rouleauMollets: {
    poses: [
      {
        root: [0, -12],
        torso: -120,
        legN: { a: [-8, -6] },
        armN: { to: [-28, -5], bend: 1 },
      },
      {
        root: [-16, -12],
        torso: -120,
        legN: { a: [-8, -6] },
        armN: { to: [-28, -5], bend: 1 },
      },
    ],
    move: 1500,
    hold: 150,
    zones: [{ m: 'mollets', side: 'N' }],
    props: [{ t: 'roller', x: 46 }],
    track: 'root',
  },
  'rouleauMollets.v': {
    poses: [
      {
        root: [2, -60],
        torso: -50,
        legN: { to: [-28, ANK], end: 0 },
        legF: { to: [26, ANK], end: 0 },
        armN: { to: [63, -98] },
      },
      {
        root: [2, -55],
        torso: -52,
        legN: { to: [-28, ANK], end: 0 },
        legF: { to: [26, ANK], end: 0 },
        armN: { to: [63, -95] },
      },
    ],
    move: 900,
    hold: 1300,
    zones: [{ m: 'mollets', side: 'N' }],
    props: [{ t: 'wall', x: 68, h: 130 }],
    track: 'kneeN',
  },
  elastiqueIschios: {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-56, -56] },
        legF: { a: [1, 0], end: -88 },
        armN: { to: [-22, -38], bend: -1 },
      },
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-80, -80] },
        legF: { a: [1, 0], end: -88 },
        armN: { to: [-26, -44], bend: -1 },
      },
    ],
    move: 1600,
    hold: [300, 1500],
    zones: [{ m: 'ischios', side: 'N' }],
    props: [{ t: 'band', from: 'handN', to: 'heelN' }],
    track: 'toeN',
  },
  'elastiqueIschios.v': {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-72, -6] },
        legF: { a: [1, 0], end: -88 },
        armN: { to: { on: 'thighN', at: 0.72, off: -6 }, bend: -1 },
      },
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-80, -80] },
        legF: { a: [1, 0], end: -88 },
        armN: { to: { on: 'thighN', at: 0.72, off: -6 }, bend: -1 },
      },
    ],
    move: 1600,
    hold: [300, 1500],
    zones: [{ m: 'ischios', side: 'N' }],
    track: 'ankleN',
  },
  hanche9090: {
    view: 'front',
    // essuie-glace : pieds au sol, les deux genoux basculent d'un côté puis de l'autre
    poses: [
      {
        // jambe avant à gauche (tibia devant le corps), jambe arrière ouverte à droite
        root: [0, -10],
        torso: -94,
        legN: { a: [164, 0], len: [0.72, 0.95], end: 0 },
        legF: { a: [6, -100], len: [0.95, 0.28], end: -100 },
        armN: { to: [-48, -5], bend: 1 },
        armF: { to: [48, -5], bend: -1 },
      },
      {
        root: [0, -10],
        torso: -90,
        legN: { a: [-118, 127], len: [0.57, 0.86], end: 180 },
        legF: { a: [-62, 53], len: [0.57, 0.86], end: 0 },
        armN: { to: [-48, -5], bend: 1 },
        armF: { to: [48, -5], bend: -1 },
      },
      {
        root: [0, -10],
        torso: -86,
        legN: { a: [174, -80], len: [0.95, 0.28], end: -80 },
        legF: { a: [16, 180], len: [0.72, 0.95], end: 180 },
        armN: { to: [-48, -5], bend: 1 },
        armF: { to: [48, -5], bend: -1 },
      },
    ],
    loop: 'pingpong',
    move: 900,
    hold: [700, 0, 700],
    zones: [{ m: 'hanches', side: 'both' }],
    key: 0,
  },
  fenteEtirement: {
    poses: [
      {
        root: [-16, -36.5],
        torso: -90,
        legN: { a: [97, 180], end: 178 },
        legF: { to: [30, ANK], end: 0 },
        armN: { a: [92, 88] },
        armF: { to: { on: 'thighF', at: 0.92, off: 6 } },
      },
      {
        root: [-4, -33],
        torso: -97,
        legN: { a: [120, 180], end: 178 },
        legF: { to: [30, ANK], end: 0 },
        armN: { a: [-98, -102] },
        armF: { to: { on: 'thighF', at: 0.92, off: 6 } },
      },
    ],
    anchor: 'kneeN',
    move: 1400,
    hold: [300, 1500],
    zones: [{ m: 'psoas', side: 'N' }],
    track: 'handN',
  },
  chatVache: {
    poses: [
      {
        root: [0, -37],
        torso: -17,
        bend: 0.3,
        head: 52,
        legN: { a: [90, 180], end: 178 },
        armN: { to: [42, -6] },
      },
      {
        root: [0, -37],
        torso: -17,
        bend: -0.2,
        head: -28,
        legN: { a: [90, 180], end: 178 },
        armN: { to: [42, -6] },
      },
    ],
    anchor: 'kneeN',
    move: 1800,
    hold: 450,
    zones: [{ m: 'colonne' }],
  },
  respiration: {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        bend: 0,
        legN: { a: [-48, 0], end: -84 },
        armN: { a: [9, 2] },
      },
      {
        root: [0, -9],
        torso: 180,
        bend: -0.09,
        legN: { a: [-48, 0], end: -84 },
        armN: { a: [9, 2] },
      },
    ],
    // inspire 4 s, expire 6 s
    move: [4000, 6000],
    hold: [150, 150],
    zones: [{ m: 'respiration' }],
    props: [{ t: 'chair', x: 26, seat: 24 }],
  },

  /* ---------------- Prévention ---------------- */
  nordic: {
    poses: [
      {
        root: [0, -37],
        torso: -90,
        legN: { a: [90, 180], end: 176 },
        armN: { a: [78, -40] },
      },
      {
        root: [26.2, -23.4],
        torso: -35,
        legN: { a: [145, 180], end: 176 },
        armN: { a: [58, 72] },
      },
    ],
    anchor: 'kneeN',
    // descente freinée (3 s), remontée aidée par les mains
    move: [2800, 1100],
    hold: [400, 250],
    zones: [{ m: 'ischios', side: 'both' }],
    props: [{ t: 'sofa', x: -78, w: 54 }],
    track: 'head',
  },
  pontElastique: {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        legN: { to: [36, ANK], end: 0 },
        legF: { to: [33, ANK], end: 0 },
        armN: { a: [9, 2] },
      },
      {
        root: [-5, -30],
        torso: 151.5,
        head: 28,
        legN: { to: [36, ANK], end: 0 },
        legF: { to: [33, ANK], end: 0 },
        armN: { a: [9, 2] },
      },
    ],
    anchor: 'shoulder',
    move: 1100,
    hold: [300, 1600],
    zones: [{ m: 'fessiers' }],
    props: [{ t: 'loop', on: 'thighN', at: 0.82 }],
    track: 'root',
  },
  'pontElastique.v': {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-30, -30] },
        legF: { to: [33, ANK], end: 0 },
        armN: { a: [9, 2] },
      },
      {
        root: [-5, -30],
        torso: 151.5,
        head: 28,
        legN: { a: [-4, -4] },
        legF: { to: [33, ANK], end: 0 },
        armN: { a: [9, 2] },
      },
    ],
    anchor: 'shoulder',
    move: 1100,
    hold: [300, 1300],
    zones: [{ m: 'fessiers' }],
    track: 'root',
  },
  copenhague: {
    view: 'front',
    poses: [
      {
        // bassin relâché
        root: [12.4, -22.5],
        torso: 196,
        legN: { to: [44, ANK], end: 8 },
        legF: { a: [-20, 0], end: 0 },
        armN: { a: [90, 180], len: [1, 0.8] },
        armF: { a: [-90, -90] },
      },
      {
        // corps aligné, jambe du dessous montée vers la chaise
        root: [11.7, -35.2],
        torso: 183.6,
        legN: { to: [66, -17], end: 8 },
        legF: { a: [3.6, 0], end: 0 },
        armN: { a: [90, 180], len: [1, 0.8] },
        armF: { a: [-90, -90] },
      },
    ],
    anchor: 'kneeF',
    move: 1100,
    hold: [500, 2200],
    zones: [{ m: 'adducteurs', side: 'F' }],
    props: [{ t: 'chair', x: 36, seat: 31, bench: true }],
    track: 'root',
  },
  fentesHalteres: {
    poses: [
      {
        root: [-1, STAND + 0.2],
        torso: -90,
        legN: { to: [0, ANK], end: 0 },
        legF: { to: [-3, ANK], end: 0 },
        armN: { a: [92, 90] },
      },
      {
        root: [-28, -36],
        torso: -86,
        legN: { to: [0, ANK], end: 0 },
        legF: { to: [-60, -10], end: 60, lift: 8 },
        armN: { a: [92, 90] },
      },
    ],
    move: [1300, 1000],
    hold: [400, 300],
    zones: [
      { m: 'quadriceps', side: 'N' },
      { m: 'fessiers' },
    ],
    props: [
      { t: 'dumbbell', at: 'handN' },
      { t: 'dumbbell', at: 'handF' },
    ],
    track: 'root',
  },
  'fentesHalteres.v': {
    poses: [
      {
        root: [-1, STAND + 0.2],
        torso: -90,
        legN: { to: [0, ANK], end: 0 },
        legF: { to: [-3, ANK], end: 0 },
        armN: { to: { on: 'torso', at: 0.1, off: 0 }, bend: 1 },
      },
      {
        root: [-28, -36],
        torso: -86,
        legN: { to: [0, ANK], end: 0 },
        legF: { to: [-60, -10], end: 60, lift: 8 },
        armN: { to: { on: 'torso', at: 0.1, off: 0 }, bend: 1 },
      },
    ],
    move: [1300, 1000],
    hold: [400, 300],
    zones: [
      { m: 'quadriceps', side: 'N' },
      { m: 'fessiers' },
    ],
    track: 'root',
  },
  equilibre: {
    poses: [
      {
        root: [-1, STAND],
        torso: -88,
        legN: { a: [90, 90], end: 0 },
        legF: { a: [70, 128], end: 40 },
        armN: { a: [62, 30] },
        armF: { a: [80, 50] },
      },
      {
        root: [1, STAND],
        torso: -92,
        legN: { a: [90, 90], end: 0 },
        legF: { a: [76, 132], end: 44 },
        armN: { a: [70, 40] },
        armF: { a: [72, 36] },
      },
    ],
    anchor: 'toeN',
    move: 1700,
    hold: 120,
    zones: [{ m: 'chevilles', side: 'N' }],
  },
  mollets: {
    poses: [
      {
        root: [-8.4, -78.2],
        torso: -90,
        legN: { a: [90, 90], end: -26 },
        armN: { a: [90, 90] },
      },
      {
        root: [-8.4, -90],
        torso: -90,
        legN: { a: [90, 90], end: 50 },
        armN: { a: [90, 90] },
      },
    ],
    anchor: 'toeN',
    move: [1100, 1500],
    hold: [250, 500],
    zones: [{ m: 'mollets', side: 'both' }],
    props: [{ t: 'step', x: -6, w: 52, h: 16 }],
    track: 'head',
  },
  monsterWalk: {
    view: 'front',
    poses: [
      {
        root: [0, -57],
        torso: -90,
        legN: { to: [-15, ANK], bend: 1, end: 180 },
        legF: { to: [15, ANK], bend: -1, end: 0 },
        armN: { to: { on: 'torso', at: 0.12, off: 11 }, bend: 1 },
        armF: { to: { on: 'torso', at: 0.12, off: -11 }, bend: -1 },
      },
      {
        root: [9, -57],
        torso: -90,
        legN: { to: [-15, ANK], bend: 1, end: 180 },
        legF: { to: [36, ANK], bend: -1, end: 0, lift: 7 },
        armN: { to: { on: 'torso', at: 0.12, off: 11 }, bend: 1 },
        armF: { to: { on: 'torso', at: 0.12, off: -11 }, bend: -1 },
      },
    ],
    move: 650,
    hold: 260,
    zones: [{ m: 'hanches', side: 'both' }],
    props: [{ t: 'band', from: { on: 'shinN', at: 0.82 }, to: { on: 'shinF', at: 0.82 } }],
    track: 'ankleF',
  },
  'monsterWalk.v': {
    view: 'front',
    poses: [
      {
        root: [0, -56],
        torso: -90,
        legN: { to: [-15, ANK], bend: 1, end: 180 },
        legF: { to: [15, ANK], bend: -1, end: 0 },
        armN: { to: { on: 'torso', at: 0.12, off: 11 }, bend: 1 },
        armF: { to: { on: 'torso', at: 0.12, off: -11 }, bend: -1 },
      },
      {
        root: [11, -56],
        torso: -90,
        legN: { to: [-15, ANK], bend: 1, end: 180 },
        legF: { to: [42, ANK], bend: -1, end: 0, lift: 8 },
        armN: { to: { on: 'torso', at: 0.12, off: 11 }, bend: 1 },
        armF: { to: { on: 'torso', at: 0.12, off: -11 }, bend: -1 },
      },
    ],
    move: 600,
    hold: 220,
    zones: [{ m: 'hanches', side: 'both' }],
    track: 'ankleF',
  },

  /* ---------------- Gainage ---------------- */
  gainageFace: {
    poses: [
      {
        root: [-3.5, -20.7],
        torso: -8.2,
        legN: { a: [171.8, 171.8], end: 72 },
        armN: { a: [90, 0] },
      },
      {
        root: [-3.5, -21.6],
        torso: -8.6,
        legN: { a: [171.6, 171.6], end: 72 },
        armN: { a: [90, 0] },
      },
    ],
    move: 1900,
    hold: 200,
    zones: [{ m: 'abdos' }],
  },
  gainageLat: {
    view: 'front',
    poses: [
      {
        root: [4.4, -19],
        torso: 203,
        legN: { a: [8, 8], end: 8 },
        legF: { a: [8, 8], end: 8 },
        armN: { a: [90, 180], len: [1, 0.8] },
        armF: { a: [-90, -90] },
      },
      {
        root: [5.3, -26.7],
        torso: 195,
        legN: { a: [15, 15], end: 15 },
        legF: { a: [15, 15], end: 15 },
        armN: { a: [90, 180], len: [1, 0.8] },
        armF: { a: [-90, -90] },
      },
    ],
    anchor: 'ankleN',
    move: 1100,
    hold: [500, 2200],
    zones: [{ m: 'tronc' }],
    track: 'root',
  },
  deadBug: {
    poses: [
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-90, 0] },
        armN: { a: [-90, -90] },
      },
      {
        root: [0, -9],
        torso: 180,
        legN: { a: [-13, -13] },
        legF: { a: [-90, 0] },
        armN: { a: [-90, -90] },
        armF: { a: [-166, -168] },
      },
    ],
    move: 1200,
    hold: 300,
    zones: [{ m: 'abdos' }],
    track: 'ankleN',
  },
  rowHalteres: {
    poses: [
      {
        root: [0, -60],
        torso: -5,
        legN: { to: [-14, ANK], end: 0 },
        legF: { to: [14, ANK], end: 0 },
        armN: { a: [92, 90] },
        armF: { to: [58, -40] },
      },
      {
        root: [0, -60],
        torso: -5,
        legN: { to: [-14, ANK], end: 0 },
        legF: { to: [14, ANK], end: 0 },
        armN: { a: [-126, 96] },
        armF: { to: [58, -40] },
      },
    ],
    move: [800, 1100],
    hold: [300, 300],
    zones: [{ m: 'dos' }],
    props: [
      { t: 'chair', x: 42, seat: 34 },
      { t: 'dumbbell', at: 'handN' },
    ],
    track: 'handN',
  },
  'rowHalteres.v': {
    poses: [
      {
        root: [0, -8],
        torso: 0,
        legN: { a: [180, 180], end: 178 },
        armN: { a: [4, 0] },
      },
      {
        root: [0, -8],
        torso: -6,
        bend: -0.12,
        head: -8,
        legN: { a: [193, 191], end: 186 },
        armN: { a: [-14, -15] },
      },
    ],
    move: 1000,
    hold: [300, 900],
    zones: [{ m: 'lombaires' }],
    track: 'handN',
  },

  /* ---------------- Mobilité ---------------- */
  rotationThoracique: {
    view: 'side',
    noGround: true,
    poses: [
      {
        root: [0, 0],
        torso: 180,
        legN: { a: [-90, 0], end: -90 },
        armN: { a: [-90, -90] },
      },
      {
        root: [0, 0],
        torso: 180,
        legN: { a: [-90, 0], end: -90 },
        armN: { a: [180, 180], len: [0.22, 0.22] },
        armF: { a: [-90, -90] },
      },
      {
        root: [0, 0],
        torso: 180,
        head: 14,
        legN: { a: [-90, 0], end: -90 },
        armN: { a: [90, 90] },
        armF: { a: [-90, -90] },
      },
    ],
    loop: 'pingpong',
    move: 750,
    hold: [500, 0, 1200],
    zones: [{ m: 'thoracique' }],
    props: [{ t: 'mat', x: -80, y: -62, w: 126, h: 124 }],
  },
  chevilles: {
    poses: [
      {
        root: [-6, -64],
        torso: -88,
        legN: { to: [8, ANK], end: 0 },
        legF: { to: [-30, ANK], end: 0 },
        armN: { to: [27, -90] },
      },
      {
        root: [4, -58],
        torso: -84,
        legN: { to: [8, ANK], end: 0 },
        legF: { to: [-30, ANK], end: 0 },
        armN: { to: [27, -88] },
      },
    ],
    move: 1000,
    hold: [200, 500],
    zones: [{ m: 'chevilles', side: 'N' }],
    props: [{ t: 'wall', x: 31, h: 140 }],
    track: 'kneeN',
  },

  /* ---------------- Activation ---------------- */
  activation: {
    poses: [
      {
        root: [0, STAND - 1.5],
        torso: -88,
        legN: { a: [2, 96], end: 10 },
        legF: { a: [90, 90], end: 0 },
        armN: { a: [116, 70] },
        armF: { a: [58, -36] },
      },
      {
        root: [0, STAND - 1.5],
        torso: -88,
        legN: { a: [90, 90], end: 0 },
        legF: { a: [2, 96], end: 10 },
        armN: { a: [58, -36] },
        armF: { a: [116, 70] },
      },
      {
        root: [0, STAND - 1.5],
        torso: -88,
        legN: { a: [100, -108], end: 168 },
        legF: { a: [90, 90], end: 0 },
        armN: { a: [58, -36] },
        armF: { a: [116, 70] },
      },
      {
        root: [0, STAND - 1.5],
        torso: -88,
        legN: { a: [90, 90], end: 0 },
        legF: { a: [100, -108], end: 168 },
        armN: { a: [116, 70] },
        armF: { a: [58, -36] },
      },
    ],
    loop: 'cycle',
    move: 340,
    hold: 70,
    zones: [{ m: 'quadriceps', side: 'both' }],
    key: 0,
  },
  squatSaut: {
    poses: [
      {
        root: [-18, -40],
        torso: -50,
        legN: { to: [0, ANK], end: 0 },
        legF: { to: [2, ANK], end: 0 },
        armN: { a: [18, 8] },
      },
      {
        root: [0, -78],
        torso: -88,
        legN: { a: [90, 90], end: 52 },
        legF: { a: [90, 90], end: 52 },
        armN: { a: [-74, -78] },
      },
    ],
    anchor: 'toeN',
    move: [420, 900],
    hold: [380, 120],
    zones: [
      { m: 'quadriceps', side: 'N' },
      { m: 'fessiers' },
    ],
    track: 'root',
    key: 0,
  },
};

/** Clé du visuel d'un exercice résolu (la variante a son propre dessin). */
export function visualKey(id: string, isVariant: boolean) {
  return isVariant ? `${id}.v` : id;
}
