// Dessin de l'athlète « écorché » en niveaux de gris ; muscles ciblés en rouge.
import type { ReactNode } from 'react';
import { L, add, dir, mul, type Skeleton, type Vec } from './rig';

/** Palette fixe : l'animation reste sur sa carte claire, quel que soit le thème. */
const C = {
  front: '#d6d6d9',
  back: '#c4c4c8',
  farFront: '#b3b3b8',
  farBack: '#a5a5aa',
  line: '#8b8b90',
  fiber: 'rgba(0,0,0,0.1)',
  hair: '#55555a',
  shorts: '#1d1d20',
  redRest: [242, 192, 192] as const,
  redOn: [212, 38, 44] as const,
  redFiber: 'rgba(120,16,20,0.5)',
};

const red = (k: number) => {
  const c = C.redRest.map((v, i) => Math.round(v + (C.redOn[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const pt = (p: Vec) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** Moitié d'un segment musculaire (avant ou arrière), avec un léger galbe et ses fibres. */
function half(p1: Vec, p2: Vec, w1: number, w2: number, side: 1 | -1, fill: string, fiber: string, bulge = 1.18): ReactNode[] {
  const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
  const d: Vec = [(p2[0] - p1[0]) / len, (p2[1] - p1[1]) / len];
  const n: Vec = [-d[1] * side, d[0] * side];
  const m: Vec = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const wm = ((w1 + w2) / 2) * bulge;
  const a = add(p1, mul(n, w1));
  const b = add(p2, mul(n, w2));
  const c = add(m, mul(n, 2 * wm - (w1 + w2) / 2));
  const shape = `M${pt(p1)} L${pt(a)} Q${pt(c)} ${pt(b)} L${pt(p2)} Z`;
  // remplissage sans contour, puis seulement le bord extérieur : pas de couture au milieu du membre
  const out: ReactNode[] = [
    <path key="s" d={shape} fill={fill} stroke={fill} strokeWidth={0.6} strokeLinejoin="round" />,
    <path key="e" d={`M${pt(a)} Q${pt(c)} ${pt(b)}`} fill="none" stroke={C.line} strokeWidth={0.9} strokeLinecap="round" />,
  ];
  if (len > 20) {
    for (const f of [0.42, 0.75]) {
      const s = add(add(p1, mul(d, len * 0.18)), mul(n, w1 * f));
      const e = add(add(p2, mul(d, -len * 0.16)), mul(n, w2 * f));
      const q = add(m, mul(n, wm * f * 1.15));
      out.push(<path key={f} d={`M${pt(s)} Q${pt(q)} ${pt(e)}`} fill="none" stroke={fiber} strokeWidth={0.7} strokeLinecap="round" />);
    }
  }
  return out;
}

interface Part {
  p1: Vec;
  p2: Vec;
  w1: number;
  w2: number;
  /** côté « avant » du segment (+1 ou -1 par rapport à sa normale) */
  ant: 1 | -1;
  front: string;
  back: string;
  far?: boolean;
  bulge?: number;
}

export function Figure({ sk, targets }: { sk: Skeleton; targets: string[] }) {
  const tension = sk.pose.tension ?? {};
  const fv = !!sk.pose.front;
  /** Couleur d'une région : rouge si ciblée (plus vif pendant la contraction), sinon gris. */
  const tone = (region: string, side: 'near' | 'far' | null, grey: string): [string, string] => {
    const keys = [region, side ? `${region}:${side}` : ''];
    const hit = keys.find((k) => k && targets.includes(k));
    if (!hit) return [grey, C.fiber];
    return [red(tension[hit] ?? tension[region] ?? 0.35), C.redFiber];
  };
  const has = (region: string, side: 'near' | 'far') => targets.includes(region) || targets.includes(`${region}:${side}`);

  const seg = (key: string, part: Part, frontRegion: string | null, backRegion: string | null, side: 'near' | 'far' | null) => {
    const [ff, fFib] = frontRegion ? tone(frontRegion, side, part.front) : [part.front, C.fiber];
    const [bf, bFib] = backRegion ? tone(backRegion, side, part.back) : [part.back, C.fiber];
    return (
      <g key={key}>
        {half(part.p1, part.p2, part.w1, part.w2, part.ant, ff, fFib, part.bulge)}
        {half(part.p1, part.p2, part.w1, part.w2, (part.ant * -1) as 1 | -1, bf, bFib, part.bulge)}
      </g>
    );
  };

  const joint = (key: string, p: Vec, r: number, fill: string) => <circle key={key} cx={p[0]} cy={p[1]} r={r} fill={fill} stroke={C.line} strokeWidth={0.8} />;

  /** De face : la moitié « intérieure » d'un segment est celle tournée vers l'axe du corps. */
  const innerAnt = (p1: Vec, p2: Vec): boolean => {
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const n: Vec = [(p2[1] - p1[1]) / len, -(p2[0] - p1[0]) / len]; // normale de la moitié ant = -1
    return n[0] * (sk.hip[0] - p1[0]) + n[1] * (sk.hip[1] - p1[1]) > 0;
  };

  const leg = (i: 0 | 1) => {
    const lg = sk.legs[i];
    const side = i === 0 ? 'near' : 'far';
    const far = i === 1 && !fv;
    const front = far ? C.farFront : C.front;
    const back = far ? C.farBack : C.back;
    const thighEnd = lg.joint;
    const shortEnd = add(lg.base, mul([thighEnd[0] - lg.base[0], thighEnd[1] - lg.base[1]], 0.3));
    // De face : cuisse = quadriceps à l'extérieur, adducteurs à l'intérieur ; jambe = mollet des deux côtés.
    let thighA: string = 'quads';
    let thighB: string = 'hams';
    let shinA: string = 'tibialis';
    let shinB: string = 'calves';
    if (fv) {
      const inner = has('adductors', side) ? 'adductors' : 'quads';
      const antIsInner = innerAnt(lg.base, lg.joint);
      thighA = antIsInner ? inner : 'quads';
      thighB = antIsInner ? 'quads' : inner;
      shinA = shinB = 'calves';
    } else if (has('adductors', side)) {
      // De profil, l'intérieur de la cuisse se devine sur sa moitié arrière.
      thighB = 'adductors';
    }
    const outward = fv ? mul([lg.base[0] - sk.hip[0], lg.base[1] - sk.hip[1]], 1.1) : ([0, 0] as Vec);
    return (
      <g key={`leg${i}`}>
        {seg('foot', { p1: lg.end, p2: lg.toe, w1: fv ? 6 : 5, w2: fv ? 5 : 3.4, ant: 1, front, back, bulge: 1 }, null, null, side)}
        {seg('shin', { p1: lg.joint, p2: lg.end, w1: 8.4, w2: 5, ant: -1, front, back }, shinA, shinB, side)}
        {joint('knee', lg.joint, 8.6, front)}
        {seg('thigh', { p1: lg.base, p2: lg.joint, w1: 14, w2: 8.8, ant: -1, front, back }, thighA, thighB, side)}
        {seg('shorts', { p1: lg.base, p2: shortEnd, w1: 15, w2: 13.6, ant: -1, front: C.shorts, back: C.shorts, bulge: 1 }, null, null, null)}
        {has('hipflex', side) && (
          <g opacity={0.92}>{half(lg.base, add(lg.base, mul([thighEnd[0] - lg.base[0], thighEnd[1] - lg.base[1]], 0.55)), 14, 11, -1, tone('hipflex', side, front)[0], C.redFiber)}</g>
        )}
        {fv && targets.includes('glutes') && (
          <ellipse cx={lg.base[0] + outward[0]} cy={lg.base[1] + outward[1]} rx={8} ry={10} fill={red(tension.glutes ?? 0.35)} opacity={0.92} />
        )}
      </g>
    );
  };

  const arm = (i: 0 | 1) => {
    const am = sk.arms[i];
    const side = i === 0 ? 'near' : 'far';
    const far = i === 1 && !fv;
    const front = far ? C.farFront : C.front;
    const back = far ? C.farBack : C.back;
    return (
      <g key={`arm${i}`}>
        {seg('fa', { p1: am.joint, p2: am.end, w1: 6.4, w2: 4.6, ant: -1, front, back }, null, null, side)}
        {joint('elbow', am.joint, 6.4, front)}
        {joint('hand', am.end, 6, front)}
        {seg('ua', { p1: am.base, p2: am.joint, w1: 8.6, w2: 6.4, ant: -1, front, back }, 'biceps', fv ? 'biceps' : 'triceps', side)}
        {joint('sh', am.base, 8.8, tone('shoulder', side, front)[0])}
      </g>
    );
  };

  const belly = sk.pose.belly ?? 1;
  const hd = sk.head;
  const h = sk.headDir;
  const r = L.headR;
  // Cheveux courts : à l'arrière du crâne de profil, sur le dessus de face.
  const hairA = add(hd, mul(dir(fv ? h + 70 : h + 30), r - 2.5));
  const hairB = add(hd, mul(dir(fv ? h - 70 : h - 125), r - 2.5));
  const pelvisDir = Math.atan2(sk.mid[1] - sk.hip[1], sk.mid[0] - sk.hip[0]);
  const glute = add(sk.hip, mul([Math.cos(pelvisDir + Math.PI / 2), Math.sin(pelvisDir + Math.PI / 2)], -9));
  const tw = fv ? 1.12 : 1; // de face, le tronc est plus large
  const torso = (
    <>
      <ellipse cx={sk.hip[0]} cy={sk.hip[1]} rx={fv ? 17 : 22} ry={fv ? 27 : 18} transform={`rotate(${(pelvisDir * 180) / Math.PI} ${sk.hip[0]} ${sk.hip[1]})`} fill={C.shorts} />
      {!fv && targets.includes('glutes') && <ellipse cx={glute[0]} cy={glute[1]} rx={13} ry={11} fill={red(tension.glutes ?? 0.35)} opacity={0.9} />}
      {seg('abs', { p1: sk.hip, p2: sk.mid, w1: 19 * tw, w2: 17.5 * tw * belly, ant: 1, front: C.front, back: C.back, bulge: 1.05 * belly }, 'abs', fv ? 'abs' : 'lowback', null)}
      {seg('chest', { p1: sk.mid, p2: sk.neck, w1: 17.5 * tw, w2: 20.5 * tw, ant: 1, front: C.front, back: C.back, bulge: 1.12 }, 'chest', fv ? 'chest' : 'upperback', null)}
      {seg('neck', { p1: sk.neck, p2: add(sk.neck, mul(dir(h), L.neck + 2)), w1: 7.5, w2: 6.5, ant: 1, front: C.front, back: C.back, bulge: 1 }, null, null, null)}
      <circle cx={hd[0]} cy={hd[1]} r={r} fill={C.front} stroke={C.line} strokeWidth={0.8} />
      <path d={`M${pt(hairA)} A${r - 2.5} ${r - 2.5} 0 0 0 ${pt(hairB)}`} fill="none" stroke={C.hair} strokeWidth={6} strokeLinecap="round" />
    </>
  );

  if (fv) {
    return (
      <g>
        {leg(1)}
        {leg(0)}
        {torso}
        {arm(1)}
        {arm(0)}
      </g>
    );
  }
  return (
    <g>
      {arm(1)}
      {leg(1)}
      {torso}
      {leg(0)}
      {arm(0)}
    </g>
  );
}
