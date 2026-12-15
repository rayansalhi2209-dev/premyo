'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { MUSCLE_LABEL, drawFrame, framePose, frameAt, ghostPath, makeRig, staticShapes, trackPath, viewBoxOf } from '@/lib/figure';
import { VISUALS } from '@/lib/exercise-visuals';

/** Muscles travaillés, en toutes lettres (pour la légende et les lecteurs d'écran). */
export function targetLabel(vkey: string): string | null {
  const vis = VISUALS[vkey];
  if (!vis) return null;
  return [...new Set(vis.zones.map((z) => MUSCLE_LABEL[z.m]))].join(' · ');
}

/**
 * Démonstration d'un exercice : un athlète à la craie, les muscles ciblés en fluo.
 * - `still` : position clé figée, avec la position de départ en fantôme et la trajectoire (vignettes, mouvement réduit).
 * - `demo` : le mouvement tourne en boucle, au tempo de l'exercice ; il se fige quand `playing` passe à false
 *   ou quand le visuel sort de l'écran.
 */
export function ExerciseFigure({
  vkey,
  mode = 'demo',
  playing = true,
  className,
  label,
}: {
  vkey: string;
  mode?: 'demo' | 'still';
  playing?: boolean;
  className?: string;
  /** texte alternatif ; sans lui, le visuel est décoratif (le nom est déjà à côté) */
  label?: string;
}) {
  const vis = VISUALS[vkey];
  const uid = useId().replace(/:/g, '');
  const rig = useMemo(() => (vis ? makeRig(vis) : null), [vis]);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const [reduced, setReduced] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const geo = useMemo(() => {
    if (!rig) return null;
    const keyIdx = rig.vis.key ?? rig.states.length - 1;
    const frame = framePose(rig, keyIdx);
    const ghostIdx = rig.states.length === 2 ? 1 - keyIdx : null;
    return {
      vb: viewBoxOf(rig, mode === 'still'),
      shapes: drawFrame(rig, frame),
      props: staticShapes(rig),
      ghost: ghostIdx === null ? null : ghostPath(rig, framePose(rig, ghostIdx)),
      track: trackPath(rig),
    };
  }, [rig, mode]);

  useEffect(() => {
    if (!rig || mode !== 'demo') return;
    const svg = svgRef.current;
    if (!svg) return;
    // mouvement réduit : position clé figée, avec le départ en fantôme et la trajectoire
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReduced(true);
      return;
    }
    let raf = 0;
    let visible = true;
    let last = performance.now();
    // on démarre sur la 1re position : le mouvement se lit depuis le début
    let t = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (playingRef.current) t += dt;
      const shapes = drawFrame(rig, frameAt(rig, t));
      for (let i = 0; i < shapes.length; i++) {
        const el = pathRefs.current[i];
        if (el) el.setAttribute('d', shapes[i].d);
      }
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(svg);
    svg.dataset.live = 'true';
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      delete svg.dataset.live;
    };
  }, [rig, mode]);

  if (!vis || !geo) return null;
  const [x, y, w, h] = geo.vb;
  const showStillAids = mode === 'still' || reduced;

  return (
    <svg
      ref={svgRef}
      className={['fig', `fig--${mode}`, className].filter(Boolean).join(' ')}
      viewBox={`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1={x.toFixed(1)} y1="0" x2={(x + w).toFixed(1)} y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.2" stopColor="currentColor" stopOpacity="1" />
          <stop offset="0.8" stopColor="currentColor" stopOpacity="1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {!vis.noGround && <line className="fig__ground" x1={x.toFixed(1)} x2={(x + w).toFixed(1)} y1={0.5} y2={0.5} stroke={`url(#g${uid})`} />}
      {geo.props.map((s) => (
        <path key={s.key} className={`fig__${s.cls}`} d={s.d} />
      ))}
      {showStillAids && geo.ghost && <path className="fig__ghost" d={geo.ghost} />}
      <g className="fig__body">
        {geo.shapes.map((s, i) => (
          <path
            key={s.key}
            ref={(el) => {
              pathRefs.current[i] = el;
            }}
            className={`fig__${s.cls}`}
            d={s.d}
          />
        ))}
      </g>
      {showStillAids && geo.track && <path className="fig__track" d={geo.track} />}
    </svg>
  );
}
