// Corrections demandées par le porteur du projet sur le contenu des séances 45 min.
// Appliquées par séance ET par combinaison de matériel (une même séance peut servir à plusieurs combinaisons),
// automatiquement à chaque import (import-seances-45.cjs), et sur le JSON actuel par apply-corrections-45.cjs.
// À retirer quand les fichiers Pages du préparateur sont corrigés.

const ELASTIC = {
  // Renforcement à dominante chaîne postérieure (J-4), versions avec élastique : la mention manquait parfois.
  'Single Leg RDL': 'Single Leg RDL avec élastique sous le pied d’appui, tenu en main',
  'Single Leg Soleus Raise': 'Single Leg Soleus Raise avec élastique sous l’avant-pied, tenu en main',
  'Single Leg Calf Raise': 'Single Leg Calf Raise avec élastique sous l’avant-pied, tenu en main',
};

/** Séance d'un jour (day) pour une combinaison de matériel (combo, ex. « velo+elastique+rouleau ») → séance corrigée. */
function correctDay(day, combo) {
  const parts = combo.split('+');
  const elastic = parts.includes('elastique') && !parts.includes('halteres');
  const bike = parts.includes('velo');
  const changes = [];
  const blocks = day.blocks.map((b) => {
    let { items, work } = b;
    // 1. « avec élastique » sur les 3 exercices de la séance chaîne postérieure
    if (elastic && /chaîne postérieure/i.test(day.title)) {
      work = work.map((w) => {
        const base = Object.keys(ELASTIC).find((k) => w.name.startsWith(k));
        if (!base || w.name === ELASTIC[base]) return w;
        changes.push(`${w.name} → ${ELASTIC[base]}`);
        return { ...w, name: ELASTIC[base] };
      });
    }
    // 2. Échauffement des séances sans vélo : « course légère » partout à la place de la marche rapide
    if (!bike && /chauffement/i.test(b.title)) {
      items = items.map((t) => {
        const out = t.replace(/^Marche rapide(?: progressive| sur place)?/i, 'Course légère');
        if (out !== t) changes.push(`${t.slice(0, 40)}… → ${out.slice(0, 40)}…`);
        return out;
      });
    }
    return { ...b, items, work };
  });
  return { day: { ...day, blocks }, changes };
}

module.exports = { correctDay };
