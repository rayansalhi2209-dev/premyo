// Importe les séances 45 min du préparateur (fichiers Apple Pages) dans l'app.
//
//   node scripts/import-seances-45.cjs ["45 mn"]
//
// Dossier attendu : <dossier>/<Poste>/<Combinaison de matériel>/<séance>.pages
// (ex. « Attaquant/Avec haltère et rouleau de massage/… .pages »).
// Résultat : lib/program45.json, lu par lib/program45.ts. Relancer après chaque mise à jour des fichiers.
// Le script signale tout ce qu'il ne comprend pas : relire les avertissements avant de publier.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { correctDay } = require('./corrections-45.cjs');

const SRC = path.resolve(process.argv[2] || '45 mn');
const OUT = path.join(__dirname, '..', 'lib', 'program45.json');
const warn = [];

const POSTES = { aillier: 'ailier', ailier: 'ailier', attaquant: 'attaquant', 'déf central': 'defenseur', 'défenseur central': 'defenseur', gardien: 'gardien', latéral: 'lateral', milieu: 'milieu' };
const DAY_ORDER = ['J+1', 'J+2', 'J-4', 'J-3', 'J-2', 'J-1', 'J'];

/**
 * Fichiers du préparateur dont le contenu ne correspond pas au matériel annoncé :
 * on utilise à la place une version cohérente. À retirer quand le fichier est corrigé.
 */
const FIXES = {
  // Le fichier « vélo, haltère et rouleau » contient la version élastique.
  'attaquant/velo+halteres+rouleau': 'attaquant/velo+halteres',
};

// ---------------- Lecture des .pages ----------------

/** Extrait un fichier d'une archive zip (un .pages est un zip). */
function unzipEntry(buf, wanted) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('archive zip illisible');
  let p = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (name === wanted) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      return method === 0 ? data : zlib.inflateRawSync(data);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`${wanted} absent de l'archive`);
}

/** Décompression Snappy (format brut, utilisé par les fichiers .iwa d'Apple). */
function snappy(buf) {
  let pos = 0, len = 0, shift = 0;
  for (;;) { const b = buf[pos++]; len |= (b & 0x7f) << shift; if (b < 0x80) break; shift += 7; }
  const out = Buffer.alloc(len);
  let o = 0;
  while (pos < buf.length) {
    const tag = buf[pos++];
    const t = tag & 3;
    if (t === 0) {
      let l = tag >> 2;
      if (l >= 60) { const n = l - 59; l = 0; for (let i = 0; i < n; i++) l |= buf[pos++] << (8 * i); }
      l += 1;
      buf.copy(out, o, pos, pos + l);
      pos += l;
      o += l;
    } else {
      let l, off;
      if (t === 1) { l = ((tag >> 2) & 7) + 4; off = ((tag >> 5) << 8) | buf[pos++]; }
      else if (t === 2) { l = (tag >> 2) + 1; off = buf[pos] | (buf[pos + 1] << 8); pos += 2; }
      else { l = (tag >> 2) + 1; off = buf.readUInt32LE(pos); pos += 4; }
      for (let i = 0; i < l; i++) { out[o] = out[o - off]; o++; }
    }
  }
  return out;
}

/** Texte du document : la plus longue chaîne lisible de Index/Document.iwa. */
function pagesText(file) {
  const iwa = unzipEntry(fs.readFileSync(file), 'Index/Document.iwa');
  const parts = [];
  for (let p = 0; p < iwa.length; ) {
    const n = iwa[p + 1] | (iwa[p + 2] << 8) | (iwa[p + 3] << 16);
    parts.push(snappy(iwa.subarray(p + 4, p + 4 + n)));
    p += 4 + n;
  }
  const runs = Buffer.concat(parts).toString('utf8').match(/[^\x00-\x08\x0e-\x1f\ufffd]{4,}/g) || [];
  runs.sort((a, b) => b.length - a.length);
  return runs[0].split('\u2028').join('\n').normalize('NFC');
}

/**
 * Noms de dossiers décompressés depuis un zip Mac sous Windows : les accents (UTF-8 CC 81 / CC 80)
 * ont été relus en CP437 et apparaissent comme « e╠ü » / « e╠Ç ». On les répare.
 */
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

/** « 2 × 6-8 / jambe », « 2 × 45 s (2 côtés) », « 4 x 30 sec » */
function parsePrescription(p) {
  const clean = p.replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(\d+)\s*[×x]\s*(.*)$/i);
  if (!m) return null;
  const sets = Number(m[1]);
  const rest = m[2].trim();
  // Effort chronométré : « 45 s », « 30 sec / côté », « 1 min »
  const timed = rest.match(/^(\d+\s*(?:s|sec|secondes?|min)\b)/i);
  let seconds = timed ? toSeconds(timed[1]) : 0;
  if (seconds && /\/\s*(côté|coté|jambe)/i.test(rest)) seconds *= 2; // une série = les deux côtés
  return { sets, reps: rest, seconds };
}

function parseFile(text, label) {
  const lines = text.split(/\r?\n/);
  const days = [];
  let day = null;
  let block = null;
  let workTable = false;
  for (let raw of lines) {
    const line = raw.replace(/\s+$/, '');
    const trimmed = line.trim();
    const dh = trimmed.match(/(?:Séance\s+)?(Jour J|J[+-]\d|^[^A-Za-z]?\+1)\s*(?:\/\s*45 min cible|-\s*45 minutes)/);
    if (dh) {
      let id = dh[1].replace(/^[^J+]*/, '');
      if (/^\+*1$/.test(id) || id === '++1') id = 'J+1';
      if (/\+1$/.test(id)) id = 'J+1';
      if (id === 'Jour J') id = 'J';
      day = { day: id, title: '', blocks: [] };
      days.push(day);
      block = null;
      continue;
    }
    if (!day || !trimmed) continue;
    if (!day.title && !block) {
      day.title = trimmed.replace(/\.$/, '');
      continue;
    }
    if (/^Total\s*:/.test(trimmed) || /^[A-ZÉa-zé ]+ : \d+ min.*·/.test(trimmed)) continue; // récapitulatifs
    const bh = trimmed.match(/^(\d)\.\s+(.+?)\s+[-—–]\s+(\d+\s*min(?:utes)?(?:\s*\d+)?)/);
    if (bh) {
      block = { title: bh[2].trim(), seconds: toSeconds(bh[3]), items: [], work: [] };
      day.blocks.push(block);
      workTable = false;
      continue;
    }
    if (!block) {
      warn.push(`${label} ${day.day} : ligne hors bloc « ${trimmed} »`);
      continue;
    }
    // En-têtes de tableau (format Ailier/Latéral)
    if (/^Exercice\t/.test(trimmed)) {
      workTable = /Séries/.test(trimmed);
      continue;
    }
    // Format « - Nom : 2 × 8 | Repos : 1 min 30 » (ou « / Repos 15 sec »)
    const wb = trimmed.match(/^(?:-\s*)?(.+?)\s*(?::\s*)?(\d+\s*[x×]\s*.+?)\s*[|/]\s*Repos\s*:?\s*(.+)$/i);
    if (wb) {
      addWork(block, wb[1], wb[2], wb[3], label, day.day);
      continue;
    }
    if (workTable && line.includes('\t')) {
      let cells = line.split('\t').map((c) => c.trim()).filter(Boolean);
      // « 2 × » « 45 sec » : la durée a glissé dans la colonne suivante
      if (cells.length >= 3 && /^\d+\s*[×x]$/.test(cells[1])) cells = [cells[0], `${cells[1]} ${cells[2]}`, cells[3]];
      // « 2 × 4 / côté 1 min 30 » : le repos est collé à la prescription
      if (cells.length === 2) {
        const glued = cells[1].match(/^(.*?)\s+(\d+\s*min(?:\s*\d+)?)$/);
        if (glued) cells = [cells[0], glued[1], glued[2]];
      }
      // « Nom 2 × 6 / jambe » « 1 min 30 » : le nom et la prescription sont dans la même colonne
      if (cells.length === 2 && !/^\d+\s*[×x]/.test(cells[1])) {
        const joined = cells[0].match(/^(.*?)\s+(\d+\s*[×x].*)$/);
        if (joined) cells = [joined[1], joined[2], cells[1]];
      }
      addWork(block, cells[0], cells[1] ?? '', cells[2], label, day.day);
      continue;
    }
    // Ligne de tableau de mobilité « Nom<TAB>Durée » ou puce « - texte » ou texte libre
    const isFree = !/^-/.test(trimmed) && !line.includes('\t');
    const text = trimmed.replace(/^-\s*/, '').replace(/\t+/g, ' : ').replace(/\s+/g, ' ').replace(/\*+$/, '');
    // Pages coupe les phrases longues : on recolle une ligne libre à la précédente si celle-ci n'était pas finie.
    const prev = block.items.length - 1;
    if (isFree && block.lastFree && prev >= 0 && !/[.!?)]$/.test(block.items[prev])) block.items[prev] += ' ' + text;
    else block.items.push(text);
    block.lastFree = isFree;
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
for (const posteDir of fs.readdirSync(SRC).sort()) {
  const posteRaw = fixName(posteDir);
  if (!fs.statSync(path.join(SRC, posteDir)).isDirectory()) continue;
  const poste = POSTES[posteRaw.toLowerCase()];
  if (!poste) throw new Error('poste inconnu : ' + posteRaw);
  for (const comboDir of fs.readdirSync(path.join(SRC, posteDir)).sort()) {
    const dir = path.join(SRC, posteDir, comboDir);
    if (!fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.pages'));
    if (files.length !== 1) warn.push(`${posteRaw}/${fixName(comboDir)} : ${files.length} fichiers .pages (1 attendu)`);
    if (!files.length) continue;
    const combo = comboKey(fixName(comboDir));
    const label = `${poste}/${combo}`;
    if (parsed[label]) warn.push(`${label} : en double (${fixName(comboDir)})`);
    const days = parseFile(pagesText(path.join(dir, files[0])), label);
    const ids = days.map((d) => d.day);
    if (ids.join() !== DAY_ORDER.join()) warn.push(`${label} : jours trouvés ${ids.join(' ')}`);
    for (const d of days) {
      const total = d.blocks.reduce((s, b) => s + (b.seconds || 0), 0);
      if (Math.abs(total - 2700) > 60) warn.push(`${label} ${d.day} : total des blocs ${Math.round(total / 60)} min`);
      for (const b of d.blocks) if (!b.seconds) warn.push(`${label} ${d.day} : bloc sans durée « ${b.title} »`);
    }
    parsed[label] = days;
  }
}
for (const [bad, good] of Object.entries(FIXES)) {
  if (parsed[bad] && parsed[good]) {
    parsed[bad] = parsed[good];
    console.log(`Correction : ${bad} remplacé par ${good} (voir FIXES)`);
  }
}
for (const [label, days] of Object.entries(parsed)) {
  const [poste, combo] = label.split('/');
  index[poste] ??= {};
  index[poste][combo] = days.map((d) => {
    const key = JSON.stringify(d, (k, v) => (k === 'lastFree' ? undefined : v));
    if (!poolIdx.has(key)) {
      poolIdx.set(key, pool.length);
      pool.push(JSON.parse(key));
    }
    return poolIdx.get(key);
  });
}

fs.writeFileSync(OUT, JSON.stringify({ sessions: pool, index }) + '\n');
console.log(`${Object.keys(index).length} postes, ${pool.length} séances uniques → ${path.relative(process.cwd(), OUT)}`);
for (const [p, c] of Object.entries(index)) console.log(`  ${p} (${Object.keys(c).length}) : ${Object.keys(c).sort().join(', ')}`);
console.log(`\n${warn.length} avertissement(s)`);
warn.forEach((w) => console.log(' -', w));
