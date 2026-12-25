// Importe les séances 30 min du préparateur (fichiers PDF) dans l'app.
//
//   node scripts/import-seances-30.cjs ["30 mn"]
//
// Dossier attendu : <dossier>/<Poste>/<Combinaison de matériel>/<séance>.pdf
// (ex. « Attaquant/Avec haltère et rouleau de massage/… .pdf »).
// Nécessite pdftotext (Poppler, fourni avec Git pour Windows / MSYS2 : /ucrt64/bin/pdftotext).
// Résultat : lib/program30.json, lu par lib/program45.ts. Relancer après chaque mise à jour des fichiers.
// Les paragraphes « Modifications : … » (notes du préparateur sur le passage de 45 à 30 min) ne sont pas repris.
// Le script signale tout ce qu'il ne comprend pas : relire les avertissements avant de publier.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { correctDay } = require('./corrections-45.cjs');

const SRC = path.resolve(process.argv[2] || '30 mn');
const OUT = path.join(__dirname, '..', 'lib', 'program30.json');
const TARGET = 30 * 60;
const warn = [];

const POSTES = { aillier: 'ailier', ailier: 'ailier', attaquant: 'attaquant', 'déf centr': 'defenseur', 'déf central': 'defenseur', 'défenseur central': 'defenseur', gardien: 'gardien', latéral: 'lateral', milieu: 'milieu' };
const DAY_ORDER = ['J+1', 'J+2', 'J-4', 'J-3', 'J-2', 'J-1', 'J'];

/** Noms de dossiers d'un zip Mac décompressé sous Windows : accents relus en CP437 (« e╠ü », « e╠Ç »). */
function fixName(name) {
  return name.replace(/╠ü/g, '\u0301').replace(/╠Ç/g, '\u0300').normalize('NFC');
}

function comboKey(folder) {
  const f = folder.toLowerCase();
  if (f.includes('sans matériel')) return 'none';
  const load = f.includes('haltère') ? 'halteres' : f.includes('élastique') ? 'elastique' : null;
  if (!load) throw new Error('combinaison de matériel inconnue : ' + folder);
  const parts = [];
  if (f.includes('vélo')) parts.push('velo');
  parts.push(load);
  if (f.includes('rouleau') && !f.includes('sans rouleau')) parts.push('rouleau');
  return parts.join('+');
}

function pdfLines(file) {
  const text = execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', file, '-'], { encoding: 'utf8' });
  return text.normalize('NFC').split(/\r?\n/);
}

// ---------------- Lecture du texte des séances ----------------

function toSeconds(s) {
  if (!s) return null;
  const t = s.toLowerCase().replace(/minutes?|mn/g, 'min');
  const m = t.match(/(\d+)\s*min\s*(\d+)?/);
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
  const sec = t.match(/(\d+)\s*(s|sec|secondes?)\b/);
  if (sec) return Number(sec[1]);
  return null;
}

/** « 2 × 6-8/jambe », « 2 × 30 sec/côté », « 1 × 45 s, deux côtés compris » */
function parsePrescription(p) {
  const clean = p.replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(\d+)\s*[×x]\s*(.*)$/i);
  if (!m) return null;
  const sets = Number(m[1]);
  const reps = m[2].trim().replace(/\s*\/\s*/g, ' / ');
  const timed = reps.match(/^(\d+\s*(?:s|sec|secondes?|min)\b)/i);
  let seconds = timed ? toSeconds(timed[1]) : 0;
  if (seconds && /\/\s*(côté|coté|jambe)/i.test(reps)) seconds *= 2; // une série = les deux côtés
  return { sets, reps, seconds };
}

/**
 * Lignes logiques : sans en-têtes / pieds de page, sans les paragraphes « Modifications »,
 * et avec les phrases coupées en fin de ligne recollées.
 */
function logicalLines(lines) {
  const out = [];
  let skipping = false;
  let prevRaw = '';
  for (const raw of lines) {
    const t = raw.replace(/\s+/g, ' ').trim();
    if (!t) { prevRaw = ''; continue; }
    if (/^PREMYO\b/.test(t) || /^PROGRAMME 30 MIN\b/i.test(t) || /^[A-ZÀ-Ü' ]+ \/ [A-ZÀ-Ü +-]+$/.test(t)) { prevRaw = ''; continue; }
    if (/^(Jour J|J[+-]\d)\s*\/\s*30 min/.test(t)) skipping = false;
    if (/^Modifications\s*:/.test(t)) skipping = true;
    if (skipping) continue;
    // Ligne coupée : la précédente remplissait la largeur de la page et ne finissait pas sa phrase.
    if (out.length && prevRaw.trim().length >= 85 && !/[.!?]$/.test(prevRaw.trim())) out[out.length - 1] += ' ' + t;
    else out.push(t);
    prevRaw = raw;
  }
  return out;
}

function parseFile(lines, label) {
  const days = [];
  let day = null;
  let block = null;
  for (const line of logicalLines(lines)) {
    const dh = line.match(/^(Jour J|J[+-]\d)\s*\/\s*30 min/);
    if (dh) {
      day = { day: dh[1] === 'Jour J' ? 'J' : dh[1], title: '', blocks: [] };
      days.push(day);
      block = null;
      continue;
    }
    if (!day) continue;
    if (!day.title && !block) {
      day.title = line.replace(/\.$/, '');
      continue;
    }
    const bh = line.match(/^(\d)\.\s+(.+?)\s+[-—–]\s+(\d+\s*min(?:utes)?(?:\s*\d+)?)/);
    if (bh) {
      block = { title: bh[2].trim(), seconds: toSeconds(bh[3]), items: [], work: [] };
      day.blocks.push(block);
      continue;
    }
    if (!block) {
      warn.push(`${label} ${day.day} : ligne hors bloc « ${line} »`);
      continue;
    }
    // « Nom : 2 × 8 | Repos : 1 min 30 »
    const wb = line.match(/^(.+?)\s*:\s*(\d+\s*[x×]\s*.+?)\s*\|\s*Repos\s*:?\s*(.+)$/i);
    if (wb) { addWork(block, wb[1], wb[2], wb[3], label, day.day); continue; }
    // « Nom : 1 × 30 sec » (sans repos)
    const wn = line.match(/^(.+?)\s*:\s*(\d+\s*[x×]\s*\d.*)$/i);
    if (wn) { addWork(block, wn[1], wn[2], null, label, day.day); continue; }
    if (/\d+\s*[x×]\s*\d/.test(line)) warn.push(`${label} ${day.day} : série non reconnue « ${line} »`);
    block.items.push(line);
  }
  return days;
}

function addWork(block, name, presc, rest, label, day) {
  const p = parsePrescription(presc);
  if (!p) {
    warn.push(`${label} ${day} : prescription illisible « ${name} : ${presc} »`);
    block.items.push(`${name} : ${presc}`);
    return;
  }
  const restSeconds = toSeconds(rest);
  if (rest && restSeconds == null) warn.push(`${label} ${day} : repos illisible « ${rest} » (${name})`);
  block.work.push({ name: name.trim().replace(/^./, (c) => c.toUpperCase()), sets: p.sets, reps: p.reps, seconds: p.seconds, rest: restSeconds ?? null });
}

// ---------------- Import ----------------

const pool = [];
const poolIdx = new Map();
const index = {};
const parsed = {};
const corrections = new Map();
for (const posteDir of fs.readdirSync(SRC).sort()) {
  if (!fs.statSync(path.join(SRC, posteDir)).isDirectory()) continue;
  const posteRaw = fixName(posteDir);
  const poste = POSTES[posteRaw.toLowerCase()];
  if (!poste) throw new Error('poste inconnu : ' + posteRaw);
  for (const comboDir of fs.readdirSync(path.join(SRC, posteDir)).sort()) {
    const dir = path.join(SRC, posteDir, comboDir);
    if (!fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.pdf'));
    if (files.length !== 1) warn.push(`${posteRaw}/${fixName(comboDir)} : ${files.length} fichiers .pdf (1 attendu)`);
    if (!files.length) continue;
    const combo = comboKey(fixName(comboDir));
    const label = `${poste}/${combo}`;
    if (parsed[label]) warn.push(`${label} : en double (${fixName(comboDir)})`);
    const days = parseFile(pdfLines(path.join(dir, files[0])), label).map((d) => {
      const { day, changes } = correctDay(d, combo);
      changes.forEach((c) => corrections.set(c, (corrections.get(c) || 0) + 1));
      return day;
    });
    const ids = days.map((d) => d.day);
    if (ids.join() !== DAY_ORDER.join()) warn.push(`${label} : jours trouvés ${ids.join(' ')}`);
    for (const d of days) {
      const total = d.blocks.reduce((s, b) => s + (b.seconds || 0), 0);
      if (Math.abs(total - TARGET) > 60) warn.push(`${label} ${d.day} : total des blocs ${Math.round(total / 60)} min`);
      for (const b of d.blocks) {
        if (!b.seconds) warn.push(`${label} ${d.day} : bloc sans durée « ${b.title} »`);
        if (!b.items.length && !b.work.length) warn.push(`${label} ${d.day} : bloc vide « ${b.title} »`);
      }
    }
    parsed[label] = days;
  }
}
for (const [label, days] of Object.entries(parsed)) {
  const [poste, combo] = label.split('/');
  index[poste] ??= {};
  index[poste][combo] = days.map((d) => {
    const key = JSON.stringify(d);
    if (!poolIdx.has(key)) {
      poolIdx.set(key, pool.length);
      pool.push(d);
    }
    return poolIdx.get(key);
  });
}

fs.writeFileSync(OUT, JSON.stringify({ sessions: pool, index }) + '\n');
console.log(`${Object.keys(index).length} postes, ${pool.length} séances uniques → ${path.relative(process.cwd(), OUT)}`);
for (const [p, c] of Object.entries(index)) console.log(`  ${p} (${Object.keys(c).length}) : ${Object.keys(c).sort().join(', ')}`);
if (corrections.size) {
  console.log('\nCorrections appliquées (scripts/corrections-45.cjs) :');
  for (const [c, n] of corrections) console.log(`  ×${n}  ${c}`);
}
console.log(`\n${warn.length} avertissement(s)`);
warn.forEach((w) => console.log(' -', w));
