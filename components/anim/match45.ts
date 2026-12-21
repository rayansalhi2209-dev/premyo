// Programme 45 min : retrouve les démonstrations à partir du texte du préparateur
// (nom d'un exercice en séries, ou ligne de consignes d'un bloc qui en cite plusieurs).
// Le texte est comparé sans accents ni majuscules ; les règles les plus précises passent d'abord
// et « consomment » le passage reconnu, pour que « Pelvic Tilt + Dead Bug » ne donne pas aussi un chat-vache.

const FOAM = '§foam';

const RULES: [RegExp, string][] = [
  // épaules et haut du corps
  [/rotation (?:externe |interne )?epaules? (?:en )?decubitus lateral/, 'sideLyingRot'],
  [/rotation externe/, 'shoulderExt'],
  [/rotation interne/, 'shoulderInt'],
  [/rotation thoracique quadrupedique|thread the needle/, 'threadNeedle'],
  [/standing thoracic(?: rotation)?/, 'standingRotation'],
  [/pompes scapulaires/, 'scapPushup'],
  [/pompes/, 'pushup'],
  [/pallof/, 'pallof'],
  [/tirage horizontal/, 'selfRow'],
  [/rowing/, 'rowHalteres'],
  [/suitcase march/, 'suitcaseMarch'],
  // fentes et squats
  [/walking lunge(?: \+ (?:reach|rotation))?/, 'lungeReach'],
  [/reverse lunge flow|fentes? dynamiques?/, 'fentesHalteres:variante'],
  [/split squat avec halteres?/, 'fentesHalteres'],
  [/split squat/, 'fentesHalteres:variante'],
  [/deep squat weight shift/, 'deepSquatShift'],
  [/squat[- ]to[- ]stand/, 'squatToStand'],
  [/cossack squat[^;,]*haltere/, 'cossackHaltere'],
  [/cossack/, 'cossack'],
  [/single leg squat/, 'slSquat'],
  [/single leg step down/, 'stepDown'],
  [/single leg rdl[^;]*haltere/, 'slRDLHaltere'],
  [/single leg rdl[^;]*elastique/, 'slRDLElastique'],
  [/single leg rdl/, 'slRDL'],
  [/single leg soleus/, 'soleusRaise'],
  [/single leg calf raise/, 'mollets'],
  [/single leg balance/, 'balanceReach'],
  // sauts et appuis
  [/single leg hop/, 'hopStick'],
  [/lateral (?:hop|bounds?)/, 'lateralBound'],
  [/broad jump/, 'broadJump'],
  [/drop landing/, 'dropLanding'],
  [/squat jumps?|saut[^;,]*(?:reception|elan)|petit saut/, 'verticalJump'],
  [/pogos? multidirectionnels?/, 'pogosMulti'],
  [/pogos?/, 'pogos'],
  [/a-skip/, 'aSkip'],
  [/toes? taps?/, 'toeTaps'],
  [/reactive shuffle|pas chasse|deplacements? (?:explosifs )?lateraux|deplacements? lateraux progressifs/, 'monsterWalk:variante'],
  [/deceleration|freinage/, 'deceleration'],
  [/acceleration/, 'sprint'],
  [/course/, 'course'],
  // ischios, fessiers, adducteurs
  [/long lever/, 'longLever'],
  [/hamstring walkout/, 'walkout'],
  [/reverse nordic/, 'reverseNordic'],
  [/nordic/, 'nordic'],
  [/(?:hip th?rust|pont fessier) unipodal/, 'pontElastique:variante'],
  [/(?:hip th?rust|pont fessier)[^;]*haltere/, 'pontHaltere'],
  [/pont fessier[^;]*elastique autour des cuisses/, 'pontElastique'],
  [/hip th?rust[^;]*elastique/, 'pontBassin'],
  [/hip th?rust|pont fessier/, 'pont'],
  [/copenhag/, 'copenhague'],
  [/adduction de hanche/, 'sideAdduction'],
  [/gainage frontal/, 'gainageFace'],
  [/gainage lateral/, 'gainageLat'],
  [/pelvic tilt \+ dead bug(?: flow)?|dead bug/, 'deadBug'],
  // mobilité
  [/pelvic tilt(?: \+ cat[- ]camel)?|cat[- ]camel(?: \+ pelvic tilt)?/, 'chatVache'],
  [/pelvic rotation|open\/close the gate|open close the gate/, 'gate'],
  [/open book/, 'rotationThoracique'],
  [/heel[- ]to[- ]glute/, 'heelToGlute'],
  [/adductor rock back/, 'adductorRock'],
  [/knee flexion rock/, 'kneeRock'],
  [/half[- ]kneeling hip flexor/, 'fenteEtirement'],
  [/(?:walking )?hamstring sweep/, 'hamSweep'],
  [/leg swings? antero[- ]?posterieurs?/, 'legSwingAP'],
  [/leg swings? (?:multidirectionnels|lateraux|lateral)|et lateraux/, 'legSwingLat'],
  [/leg swings?/, 'legSwingAP'],
  [/mobilite cheville en fente/, 'ankleLunge'],
  [/knee[- ]to[- ]wall|mobilite (?:dynamique )?des chevilles|mobilite chevilles|ankle mobility/, 'chevilles'],
  // récupération
  [/foam roll/, FOAM],
  [/auto[- ]massage/, 'rouleauQuadri:variante'],
  [/respiration/, 'respiration'],
  [/velo/, 'velo'],
  [/\bmarche\b/, 'velo:variante'],
  [/squat/, 'squatSaut'],
];

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .toLowerCase();

/** Démonstrations citées dans un texte, dans l'ordre où elles apparaissent (sans doublon). */
export function animsIn(text: string): string[] {
  let t = fold(text);
  const hits: [number, string][] = [];
  for (const [re, key] of RULES) {
    t = t.replace(new RegExp(re.source, 'g'), (m: string, ...rest: unknown[]) => {
      const at = rest[rest.length - 2] as number;
      if (key === FOAM) {
        // « Foam Roll quadriceps, mollets et ischios » : un rouleau par zone citée
        const seg = t.slice(at).split(/[;•]/)[0];
        if (/quadri/.test(seg)) hits.push([at, 'rouleauQuadri']);
        if (/mollet|ischio/.test(seg) || !/quadri/.test(seg)) hits.push([at + 0.5, 'rouleauMollets']);
      } else hits.push([at, key]);
      return ' '.repeat(m.length);
    });
  }
  return [...new Set(hits.sort((a, b) => a[0] - b[0]).map((h) => h[1]))];
}

/** Démonstration d'un exercice en séries (la première reconnue dans son nom). */
export function animFor(name: string): string | null {
  return animsIn(name)[0] ?? null;
}

/** Nom court de chaque démonstration (légende des vignettes, lecteurs d'écran). */
export const ANIM_LABEL: Record<string, string> = {
  chatVache: 'Chat-vache',
  hanche9090: 'Hanche 90/90',
  fenteEtirement: 'Étirement psoas à genou',
  rotationThoracique: 'Open book',
  chevilles: 'Genou au mur',
  elastiqueIschios: 'Étirement ischios',
  'elastiqueIschios:variante': 'Étirement ischios',
  rouleauQuadri: 'Rouleau quadriceps',
  'rouleauQuadri:variante': 'Auto-massage',
  respiration: 'Respiration',
  velo: 'Vélo',
  'velo:variante': 'Marche',
  rouleauMollets: 'Rouleau mollets & ischios',
  'rouleauMollets:variante': 'Étirement mollets',
  nordic: 'Nordic',
  pontElastique: 'Pont fessier élastique',
  'pontElastique:variante': 'Pont fessier unipodal',
  copenhague: 'Copenhague',
  fentesHalteres: 'Fente avec haltères',
  'fentesHalteres:variante': 'Fente arrière',
  equilibre: 'Équilibre',
  mollets: 'Montées sur pointes',
  monsterWalk: 'Marche latérale élastique',
  'monsterWalk:variante': 'Pas chassés',
  gainageFace: 'Gainage face',
  gainageLat: 'Gainage latéral',
  deadBug: 'Dead bug',
  rowHalteres: 'Rowing',
  'rowHalteres:variante': 'Superman',
  activation: 'Genoux & talons-fesses',
  squatSaut: 'Squat',
  pogos: 'Pogos',
  pogosMulti: 'Pogos multidirectionnels',
  aSkip: 'A-skip',
  course: 'Course',
  sprint: 'Accélération',
  deceleration: 'Freinage',
  lateralBound: 'Bond latéral',
  toeTaps: 'Toe taps',
  verticalJump: 'Saut vertical',
  broadJump: 'Saut en longueur',
  hopStick: 'Saut sur une jambe',
  dropLanding: 'Drop landing',
  pont: 'Pont fessier',
  pontHaltere: 'Pont fessier haltère',
  pontBassin: 'Hip thrust élastique',
  longLever: 'Pont levier long',
  walkout: 'Hamstring walkout',
  slRDL: 'RDL une jambe',
  slRDLHaltere: 'RDL une jambe haltère',
  slRDLElastique: 'RDL une jambe élastique',
  slSquat: 'Squat une jambe',
  stepDown: 'Step down',
  soleusRaise: 'Soléaire une jambe',
  balanceReach: 'Équilibre + reach',
  cossack: 'Cossack squat',
  cossackHaltere: 'Cossack squat haltère',
  sideAdduction: 'Adduction sur le côté',
  shoulderExt: 'Rotation externe',
  shoulderInt: 'Rotation interne',
  sideLyingRot: 'Rotation externe allongé',
  pushup: 'Pompes',
  scapPushup: 'Pompes scapulaires',
  pallof: 'Pallof press',
  suitcaseMarch: 'Suitcase march',
  selfRow: 'Tirage auto-résisté',
  kneeRock: 'Knee flexion rock',
  adductorRock: 'Adductor rock back',
  threadNeedle: 'Thread the needle',
  standingRotation: 'Rotation thoracique debout',
  gate: 'Open/close the gate',
  legSwingAP: 'Leg swings avant-arrière',
  legSwingLat: 'Leg swings latéraux',
  heelToGlute: 'Talon-fesse',
  hamSweep: 'Hamstring sweep',
  lungeReach: 'Fente + bras levés',
  squatToStand: 'Squat-to-stand',
  deepSquatShift: 'Deep squat shift',
  reverseNordic: 'Reverse nordic',
  ankleLunge: 'Cheville en fente',
};
