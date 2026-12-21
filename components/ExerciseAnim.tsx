'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Figure } from './anim/Figure';
import { EXERCISE_ANIMS } from './anim/catalog';
import { poseAt, skeleton, type Skeleton } from './anim/rig';
import type { ExerciseAnimDef } from './anim/exercises';

/** Cadrage automatique : carré qui englobe l'athlète sur tout le cycle (+ le sol), avec une marge. */
export function frame(def: ExerciseAnimDef): [number, number, number] {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const grow = (p: number[], r = 0) => {
    x1 = Math.min(x1, p[0] - r); y1 = Math.min(y1, p[1] - r); x2 = Math.max(x2, p[0] + r); y2 = Math.max(y2, p[1] + r);
  };
  for (let i = 0; i <= 24; i++) {
    const sk: Skeleton = skeleton(poseAt(def.frames, i / 24, def.linear));
    grow(sk.head, 18); grow(sk.hip, 22); grow(sk.mid, 20); grow(sk.neck, 20);
    sk.arms.forEach((a) => { grow(a.joint, 8); grow(a.end, 8); });
    sk.legs.forEach((l) => { grow(l.joint, 10); grow(l.end, 8); grow(l.toe, 6); });
  }
  if (def.extent) { grow([def.extent[0], def.extent[1]]); grow([def.extent[2], def.extent[3]]); }
  if (def.ground) y2 = Math.max(y2, 338);
  const side = Math.max(x2 - x1, y2 - y1) + 36;
  return [(x1 + x2) / 2 - side / 2, (y1 + y2) / 2 - side / 2 + (def.ground ? 6 : 0), side];
}

/** Identifiant d'animation d'un exercice (null si l'exercice n'a pas encore d'animation). */
export function animKey(id: string, isVariant: boolean): string | null {
  const key = isVariant ? `${id}:variante` : id;
  return key in EXERCISE_ANIMS ? key : null;
}

/**
 * Animation en boucle d'un exercice : athlète anatomique gris, muscles ciblés en rouge.
 * Se met en pause hors de l'écran ; figée sur la position clé si l'utilisateur réduit les animations.
 * `still` : affiche seulement la position clé (vignettes).
 */
export function ExerciseAnim({ id, label, still = false, className }: { id: string; label: string; still?: boolean; className?: string }) {
  const def = EXERCISE_ANIMS[id];
  const view = useMemo(() => (def ? frame(def) : ([0, 0, 400] as [number, number, number])), [def]);
  const ref = useRef<SVGSVGElement>(null);
  const [u, setU] = useState(def?.still ?? 0);
  // Rendu côté appareil uniquement : décoratif, et évite les écarts d'arrondi entre serveur et navigateur.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    if (!def || still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setU(def?.still ?? 0);
      return;
    }
    let raf = 0;
    let visible = true;
    const t0 = performance.now() - def.still * def.period * 1000;
    const tick = (now: number) => {
      if (visible) setU((((now - t0) / 1000) % def.period) / def.period);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [def, still, mounted]);

  if (!def) return null;
  if (!mounted) return <span className={className} aria-hidden="true" />;
  const sk = skeleton(poseAt(def.frames, u, def.linear));
  const [x, y, side] = view;
  return (
    <svg ref={ref} className={className} viewBox={`${x} ${y} ${side} ${side}`} role="img" aria-label={`Démonstration : ${label}`}>
      <rect x={x} y={y} width={side} height={side} fill="#fbfbfc" />
      {def.ground && <ellipse cx={sk.hip[0] + 20} cy={332} rx={130} ry={7} fill="rgba(0,0,0,0.07)" />}
      {def.back?.(sk)}
      {/* fade : l'athlète disparaît le temps de revenir au départ (sauts vers l'avant) */}
      <g opacity={1 - (sk.pose.prop?.fade ?? 0)}>
        <Figure sk={sk} targets={def.targets} />
        {def.front?.(sk)}
      </g>
    </svg>
  );
}
