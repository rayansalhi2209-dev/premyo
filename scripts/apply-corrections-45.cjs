// Applique scripts/corrections-45.cjs au fichier lib/program45.json actuel (sans les fichiers Pages).
//   node scripts/apply-corrections-45.cjs
// Les séances sont « dépliées » par poste et combinaison de matériel, corrigées, puis regroupées à nouveau.

const fs = require('fs');
const path = require('path');
const { correctDay } = require('./corrections-45.cjs');

const FILE = path.join(__dirname, '..', 'lib', 'program45.json');
const { sessions, index } = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const pool = [];
const poolIdx = new Map();
const out = {};
const log = new Map();
for (const [poste, combos] of Object.entries(index)) {
  out[poste] = {};
  for (const [combo, ids] of Object.entries(combos)) {
    out[poste][combo] = ids.map((i) => {
      const { day, changes } = correctDay(sessions[i], combo);
      changes.forEach((c) => log.set(c, (log.get(c) || 0) + 1));
      const key = JSON.stringify(day);
      if (!poolIdx.has(key)) {
        poolIdx.set(key, pool.length);
        pool.push(day);
      }
      return poolIdx.get(key);
    });
  }
}

fs.writeFileSync(FILE, JSON.stringify({ sessions: pool, index: out }) + '\n');
console.log(`${sessions.length} → ${pool.length} séances uniques`);
for (const [c, n] of log) console.log(`  ×${n}  ${c}`);
