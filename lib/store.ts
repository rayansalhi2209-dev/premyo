// Stockage local des données du joueur.
// Chaque joueur a un identifiant présent dans son lien individuel (?j=xxxx) :
// ses données sont rangées sous cette clé dans le navigateur.

export const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;
export type Day = (typeof DAYS)[number];

export const LEVELS = ['L1', 'L2', 'L3', 'N1', 'N2', 'R1', 'R2', 'R3', 'D1', 'D2', 'D3', 'D4', 'D5', 'Autre'] as const;
export const POSITIONS = [
  'Gardien',
  'Défenseur central',
  'Latéral',
  'Piston',
  'Milieu défensif',
  'Milieu offensif',
  'Ailier',
  'Avant-centre',
] as const;

/** 15 min : pas encore disponible (« Bientôt ») ; 30 et 45 min suivent les programmes du préparateur. */
export const DURATIONS = [
  { id: 15, label: '15 min', soon: true },
  { id: 30, label: '30 min' },
  { id: 45, label: '45 min et plus' },
] as const;
/** Durée proposée par défaut, et à la place d'une durée pas encore disponible. */
export const AVAILABLE_DURATION = 45;
/** La durée a-t-elle déjà ses séances ? (15 min : pas encore) */
export const isDurationAvailable = (d: number | undefined) => d === 30 || d === 45;
export type Duration = 15 | 30 | 45;

export const EQUIPMENT = [
  { id: 'elastique', label: 'Élastique' },
  { id: 'rouleau', label: 'Rouleau de massage' },
  { id: 'halteres', label: 'Haltères' },
  { id: 'velo', label: "Vélo d'appartement" },
] as const;
export type EquipmentId = (typeof EQUIPMENT)[number]['id'];

export interface Profile {
  lastName: string;
  firstName: string;
  age: string;
  level: string;
  levelOther: string;
  club: string;
  position: string;
}

export interface Schedule {
  trainingDays: Day[];
  matchDay: Day | '';
}

export interface Availability {
  duration: Duration | 0;
  equipment: EquipmentId[];
  noEquipment: boolean;
}

export interface Settings {
  /** « system » suit le thème clair / sombre de l'appareil. Par défaut : sombre (« Terrain de nuit »). */
  theme: 'system' | 'dark' | 'light';
  /** Version des réglages : 2 = le sombre est le thème par défaut. */
  v?: number;
  restSeconds: number;
  sound: boolean;
  vibration: boolean;
}

export interface PlayerData {
  profile: Profile | null;
  schedule: Schedule | null;
  availability: Availability | null;
  settings: Settings;
  /** dates ISO (AAAA-MM-JJ) des séances réalisées */
  completed: string[];
  /** ressenti après la séance (1 = très dur … 5 = très facile), par date ISO */
  feedback: Record<string, number>;
  /** état du jour rempli par le joueur (fatigue, douleurs, sommeil), par date ISO */
  dayCheck: Record<string, DayCheck>;
  /** l'écran de bienvenue a été passé */
  introSeen: boolean;
  createdAt: string;
}

/** État du jour : 1 = très bas … 5 = très bon pour le sommeil ; 1 = aucune … 5 = épuisé pour la fatigue. */
export interface DayCheck {
  fatigue: number;
  sleep: number;
  pain: 'none' | 'light' | 'strong';
  /** zone de la douleur, en clair (« genou droit ») */
  zone?: string;
}

export const DEFAULT_SETTINGS: Settings = { v: 2, theme: 'dark', restSeconds: 15, sound: true, vibration: true };

const KEY_PREFIX = 'premyo:player:';
const LAST_ID_KEY = 'premyo:lastId';

function randomId(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  // 12 caractères : le lien personnel donne accès aux données du joueur, il doit être impossible à deviner.
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  bytes.forEach((b) => (out += alphabet[b % alphabet.length]));
  return out;
}

/** Récupère l'identifiant du joueur depuis l'URL, ou en crée un et l'ajoute au lien. */
export function resolvePlayerId(): string {
  const url = new URL(window.location.href);
  let id = url.searchParams.get('j');
  if (!id || !/^[a-z0-9]{4,32}$/.test(id)) {
    id = safeGet(LAST_ID_KEY) || randomId();
    url.searchParams.set('j', id);
    try {
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* adresse non modifiable (cadre intégré) */
    }
  }
  safeSet(LAST_ID_KEY, id);
  return id;
}

/**
 * Transfert vers l'app de l'écran d'accueil. Sur iPhone, l'app ajoutée à l'écran d'accueil a son propre
 * stockage, séparé de Safari : pendant le tuto, les données du joueur voyagent dans le lien (?imp=…),
 * puis l'app installée les reprend au premier lancement et retire le paramètre.
 */
export const TRANSFER_PARAM = 'imp';
/** Le tuto « écran d'accueil » a déjà été montré sur cet appareil. */
export const INSTALL_GUIDE_KEY = 'premyo:install-guide';

export function encodeTransfer(data: PlayerData): string {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeTransfer(value: string): Partial<PlayerData> | null {
  try {
    const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const parsed = JSON.parse(json) as Partial<PlayerData>;
    return parsed && typeof parsed === 'object' && parsed.profile ? parsed : null;
  } catch {
    return null;
  }
}

// ---------- Séance en cours (barre « Reprendre ») ----------
/** Où le joueur en était quand il a quitté sa séance : valable le jour même seulement. */
export interface SessionProgress {
  tplId: string;
  name: string;
  date: string;
  step: number;
  left: number;
  elapsed: number;
  /** durée prévue de la séance, en secondes */
  total: number;
}
const PROGRESS_PREFIX = 'premyo:progress:';

export function saveProgress(playerId: string, p: SessionProgress) {
  safeSet(PROGRESS_PREFIX + playerId, JSON.stringify(p));
}

export function loadProgress(playerId: string): SessionProgress | null {
  try {
    const p = JSON.parse(safeGet(PROGRESS_PREFIX + playerId) ?? 'null') as SessionProgress | null;
    return p && p.date === toISO(new Date()) ? p : null;
  } catch {
    return null;
  }
}

export function clearProgress(playerId: string) {
  try {
    localStorage.removeItem(PROGRESS_PREFIX + playerId);
  } catch {
    /* stockage indisponible */
  }
}

export function playerLink(id: string): string {
  const url = new URL('/', window.location.origin);
  url.searchParams.set('j', id);
  return url.toString();
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible (navigation privée) : on continue en mémoire */
  }
}

export function emptyPlayer(): PlayerData {
  return {
    profile: null,
    schedule: null,
    availability: null,
    settings: { ...DEFAULT_SETTINGS },
    completed: [],
    feedback: {},
    dayCheck: {},
    introSeen: false,
    createdAt: new Date().toISOString(),
  };
}

export function loadPlayer(id: string): PlayerData {
  const raw = safeGet(KEY_PREFIX + id);
  if (!raw) return emptyPlayer();
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerData>;
    // Les anciens enregistrements n'ont pas tous les champs : on complète avec les valeurs par défaut.
    return {
      ...emptyPlayer(),
      ...parsed,
      introSeen: parsed.introSeen ?? Boolean(parsed.profile),
      feedback: parsed.feedback ?? {},
      dayCheck: parsed.dayCheck ?? {},
      settings: migrateSettings(parsed.settings),
    };
  } catch {
    return emptyPlayer();
  }
}

/**
 * Réglages enregistrés avant le retour de l'identité « Terrain de nuit » : « Automatique » était la valeur
 * par défaut, pas un choix du joueur. On passe donc ces joueurs en sombre, une seule fois.
 */
function migrateSettings(saved?: Partial<Settings>): Settings {
  const s = { ...DEFAULT_SETTINGS, ...saved };
  if ((saved?.v ?? 1) < 2 && s.theme === 'system') s.theme = 'dark';
  return { ...s, v: 2 };
}

export function savePlayer(id: string, data: PlayerData) {
  safeSet(KEY_PREFIX + id, JSON.stringify(data));
}

export function clearPlayer(id: string) {
  try {
    localStorage.removeItem(KEY_PREFIX + id);
    localStorage.removeItem(PROGRESS_PREFIX + id);
  } catch {
    /* rien */
  }
}

export function isSetupComplete(d: PlayerData): boolean {
  return Boolean(d.profile && d.schedule && d.availability);
}

// ---------- Dates ----------
export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 0 = lundi … 6 = dimanche */
export function dayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - dayIndex(r));
  return r;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/**
 * Posé dans <head> avant le rendu : applique le thème enregistré sans flash,
 * et la couleur de la barre d'état (#f2f1ea = --bg du thème clair dans globals.css).
 */
/** Thème réellement affiché : « system » est résolu selon la préférence de l'appareil. */
export function resolveTheme(theme: Settings['theme']): 'dark' | 'light' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const THEME_BOOT_SCRIPT = `(function(){try{var t='dark';var u=new URL(location.href);var id=u.searchParams.get('j')||localStorage.getItem('${LAST_ID_KEY}');if(id){var d=JSON.parse(localStorage.getItem('${KEY_PREFIX}'+id)||'null');if(d&&d.settings&&d.settings.theme&&(d.settings.theme!=='system'||d.settings.v>=2))t=d.settings.theme;}if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#f2f1ea':'#080c0a');}catch(e){}})();`;

export function formatLongDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
