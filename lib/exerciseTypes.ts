// Type de chaque exercice de la bibliothèque (onglet Exercices), un seul par exercice.
// Tiré des séances 30 et 45 min du préparateur : le type du bloc où l'exercice revient le plus souvent.
// Les exercices du seul programme standard sont classés à la main. Relecture : docs/TYPES-EXERCICES.md.
// Clé : identifiant de la démonstration (components/anim/match45.ts, ANIM_LABEL).

export const EXERCISE_TYPES = ['echauffement', 'renforcement', 'mobilite', 'recuperation'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Dans l'ordre d'une séance. */
export const EXERCISE_TYPE_LABEL: Record<ExerciseType, string> = {
  echauffement: 'Échauffement',
  renforcement: 'Renforcement',
  mobilite: 'Mobilité',
  recuperation: 'Récupération',
};

const E = 'echauffement', R = 'renforcement', M = 'mobilite', C = 'recuperation';

export const EXERCISE_TYPE: Record<string, ExerciseType> = {
  // Échauffement
  legSwingAP: E, // Balancés de jambe avant-arrière
  legSwingLat: E, // Balancés de jambe latéraux
  course: E, // Course
  activation: E, // Genoux & talons-fesses (programme standard)
  'monsterWalk:variante': E, // Pas chassés (aussi en renforcement, surtout en échauffement)
  squatSaut: E, // Squat

  // Renforcement
  sprint: R, // Accélération
  sideAdduction: R, // Adduction sur le côté
  lateralBound: R, // Bond latéral
  copenhague: R, // Copenhague
  stepDown: R, // Descente de marche
  fentesHalteres: R, // Fente avec haltères
  deceleration: R, // Freinage
  pallof: R, // Gainage anti-rotation
  gainageFace: R, // Gainage face
  gainageLat: R, // Gainage latéral
  suitcaseMarch: R, // Marche chargée d'un côté
  monsterWalk: R, // Marche latérale élastique (programme standard)
  soleusRaise: R, // Montée sur pointe genou fléchi
  aSkip: R, // Montées de genoux sautillées
  mollets: R, // Montées sur pointes
  nordic: R, // Nordique
  pushup: R, // Pompes
  scapPushup: R, // Pompes scapulaires
  pont: R, // Pont fessier
  pontHaltere: R, // Pont fessier haltère
  'pontElastique:variante': R, // Pont fessier unipodal
  pontElastique: R, // Pont fessier élastique
  walkout: R, // Pont ischios en marche
  longLever: R, // Pont ischios jambes allongées
  pontBassin: R, // Poussée de hanches élastique
  shoulderExt: R, // Rotation externe
  sideLyingRot: R, // Rotation externe allongé
  shoulderInt: R, // Rotation interne
  rowHalteres: R, // Rowing
  dropLanding: R, // Réception après une chute
  broadJump: R, // Saut en longueur
  hopStick: R, // Saut sur une jambe
  verticalJump: R, // Saut vertical
  pogos: R, // Sauts pogo
  pogosMulti: R, // Sauts pogo multidirectionnels
  slRDL: R, // Soulevé de terre une jambe
  slRDLHaltere: R, // Soulevé de terre une jambe, haltère
  slRDLElastique: R, // Soulevé de terre une jambe, élastique
  cossack: R, // Squat cosaque
  cossackHaltere: R, // Squat cosaque haltère
  slSquat: R, // Squat une jambe
  'rowHalteres:variante': R, // Superman (programme standard)
  selfRow: R, // Tirage auto-résisté
  toeTaps: R, // Touchers de pointe
  equilibre: R, // Équilibre (programme standard)
  balanceReach: R, // Équilibre et allonge

  // Mobilité
  hamSweep: M, // Balayage ischios
  adductorRock: M, // Bascule arrière adducteurs
  kneeRock: M, // Bascule genoux fléchis
  chatVache: M, // Chat-vache
  ankleLunge: M, // Cheville en fente
  threadNeedle: M, // Enfiler l'aiguille
  lungeReach: M, // Fente + bras levés
  'fentesHalteres:variante': M, // Fente arrière
  deadBug: M, // Gainage dos au sol (utilisé en mobilité par le préparateur)
  chevilles: M, // Genou au mur
  hanche9090: M, // Hanche 90/90 (programme standard)
  rotationThoracique: M, // Livre ouvert
  reverseNordic: M, // Nordique inversé
  gate: M, // Ouvrir et fermer la porte
  standingRotation: M, // Rotation thoracique debout
  deepSquatShift: M, // Squat profond avec transfert
  squatToStand: M, // Squat vers debout
  heelToGlute: M, // Talon-fesse
  elastiqueIschios: M, // Étirement ischios (programme standard)
  'rouleauMollets:variante': M, // Étirement mollets (programme standard)
  fenteEtirement: M, // Étirement psoas à genou

  // Récupération
  'rouleauQuadri:variante': C, // Auto-massage
  'velo:variante': C, // Marche
  respiration: C, // Respiration
  rouleauMollets: C, // Rouleau mollets & ischios
  rouleauQuadri: C, // Rouleau quadriceps
  velo: C, // Vélo (aussi en échauffement, surtout en récupération active)
};
