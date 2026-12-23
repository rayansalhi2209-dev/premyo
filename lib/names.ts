/**
 * Noms d'exercices en français, partout dans l'app.
 * Les séances du préparateur (lib/program45.json) gardent leurs noms d'origine, souvent en anglais :
 * ce dictionnaire ne change que l'affichage. La correspondance avec les animations (anim/match45.ts)
 * continue de lire le texte d'origine. Liste à faire valider : docs/NOMS-EXERCICES.md.
 *
 * Ordre important : les expressions longues avant les courtes (« Single Leg RDL » avant « RDL »).
 */
const RULES: [RegExp, string][] = [
  // Ischios
  [/\bSingle Leg RDL\b/gi, 'Soulevé de terre sur une jambe'],
  [/\bRDL\b/g, 'soulevé de terre'],
  [/\bLong Lever Hamstring Bridge\b/gi, 'Pont ischios jambes allongées'],
  [/\bHamstring Walkout\b/gi, 'Pont ischios en marche'],
  [/\bWalking Hamstring Sweep\b/gi, 'Balayage ischios en marchant'],
  [/\bReverse Nordic\b/gi, 'Nordique inversé'],
  [/\bNordic Hamstring\b/gi, 'Nordique ischios'],
  [/\bNordic\b/g, 'Nordique'],
  // Hanches, fessiers, adducteurs
  [/\bHip (?:Thrust|trust)\b/gi, 'Poussée de hanches'],
  [/\bHalf-Kneeling Hip Flexor\b/gi, 'Étirement des fléchisseurs de hanche à genou'],
  [/\bAdductor Rock Back\b/gi, 'Bascule arrière adducteurs'],
  [/\bCopenhagen\b/gi, 'Copenhague'],
  [/\bOpen\/Close the Gate\b/gi, 'Ouvrir et fermer la porte'],
  // Jambes
  [/\bSingle Leg Soleus Raise\b/gi, 'Montée sur pointe genou fléchi sur une jambe'],
  [/\bSingle Leg Calf Raise\b/gi, 'Montée sur pointe sur une jambe'],
  [/\bSingle Leg Squat\b/gi, 'Squat sur une jambe'],
  [/\bSingle Leg Step Down\b/gi, 'Descente de marche sur une jambe'],
  [/\bSingle Leg Hop \+ Stick\b/gi, 'Saut sur une jambe et réception stable'],
  [/\bSingle Leg Balance \+ Reach\b/gi, 'Équilibre sur une jambe et allonge'],
  [/\bSplit Squat\b/gi, 'Fente statique'],
  [/\bCossack Squat\b/gi, 'Squat cosaque'],
  [/\bSquat-to-Stand\b/gi, 'Squat vers debout'],
  [/\bDeep Squat Weight Shift\b/gi, 'Squat profond avec transfert de poids'],
  [/\bSquat Jumps?\b/gi, 'Squats sautés'],
  [/\bReverse Lunge Flow\b/gi, 'Enchaînement de fentes arrière'],
  [/\bWalking Lunge \+ Reach\b/gi, 'Fentes marchées bras tendus'],
  [/\bWalking Lunge \+ Rotation\b/gi, 'Fentes marchées avec rotation'],
  [/\bWalking Lunge\b/gi, 'Fentes marchées'],
  [/\bKnee[- ]to[- ]Wall\b/gi, 'Genou au mur'],
  [/\bKnee Flexion Rock\b/gi, 'Bascule genoux fléchis'],
  [/\bHeel-to-Glute\b/gi, 'Talon-fesse'],
  [/\bAnkle Mobility Flow\b/gi, 'Enchaînement de mobilité des chevilles'],
  [/\bLeg Swings? multidirectionnels\b/gi, 'Balancés de jambe multidirectionnels'],
  [/\bLeg Swings? (antéro[- ]postérieurs?)\b/gi, 'Balancés de jambe avant-arrière'],
  [/\bLeg Swings? (latéra(?:l|ux))\b/gi, 'Balancés de jambe latéraux'],
  [/\bLeg Swings?\b/gi, 'Balancés de jambe'],
  // Appuis, sauts, changements de direction
  [/\bLateral Bounds?\b/gi, 'Bonds latéraux'],
  [/\bLateral Hop \+ Stick\b/gi, 'Saut latéral et réception stable'],
  [/\bBroad Jump \+ Stick \(saut horizontal\)/gi, 'Saut en longueur et réception stable'],
  [/\bDrop Landing\b/gi, 'Réception après une chute'],
  [/\b(?:Deceleration|Décélération) Drill\b/gi, 'Exercice de freinage'],
  [/\bReactive Shuffle\b/gi, 'Pas chassés réactifs'],
  [/\b(?:Multidirectional Toe Taps|Toes? taps multidir+ection+els?)\b/gi, 'Touchers de pointe multidirectionnels'],
  [/\bPogos? jump\b/gi, 'Sauts pogo'],
  [/\bPogos multidirectionnels\b/gi, 'Sauts pogo multidirectionnels'],
  [/\bPogos\b/g, 'Sauts pogo'],
  [/\bA-Skip\b/gi, 'Montées de genoux sautillées'],
  [/\b\+ Stabilisation\b/g, 'et stabilisation'],
  // Tronc, haut du corps
  [/\bPelvic Tilt \+ Dead Bug Flow\b/gi, 'Bascule du bassin et gainage dos au sol'],
  [/\bDead Bug\b/gi, 'Gainage dos au sol'],
  [/\bPallof Press\b/gi, 'Gainage anti-rotation'],
  [/\bSuitcase March\b/gi, 'Marche chargée d’un côté'],
  [/\bPelvic Tilt \+ Cat-Camel\b/gi, 'Bascule du bassin et chat-vache'],
  [/\bCat-Camel \+ Pelvic Tilt\b/gi, 'Chat-vache et bascule du bassin'],
  [/\bpelvic tilt \+ cat[- ]camel\b/gi, 'bascule du bassin et chat-vache'],
  [/\bCat-Camel\b/gi, 'Chat-vache'],
  [/\bPelvic Tilt\b/gi, 'Bascule du bassin'],
  [/\bOpen Book\b/gi, 'Livre ouvert'],
  [/\bThread the Needle\b/gi, 'Enfiler l’aiguille'],
  [/\bStanding Thoracic Rotation\b/gi, 'Rotation thoracique debout'],
  [/\bStanding Thoracic\b/gi, 'Rotation thoracique debout'],
  // Matériel
  [/\bFoam Roll\b/gi, 'Rouleau de massage'],
  // Accords
  [/(Poussée de hanches) unipodal\b/g, '$1 unipodale'],
];

/** Nom ou consigne du préparateur, affiché en français. */
export function fr(text: string): string {
  let out = text;
  for (const [re, to] of RULES) out = out.replace(re, to);
  // Majuscule en début de texte si le remplacement l'a fait commencer en minuscule.
  return out.charAt(0).toUpperCase() + out.slice(1);
}
