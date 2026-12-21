// Toutes les démonstrations : séances de base + programme 45 min.
import { EXERCISE_ANIMS as BASE } from './exercises';
import { ANIMS_45 } from './exercises45';

export const EXERCISE_ANIMS = { ...BASE, ...ANIMS_45 };
export type { ExerciseAnimDef } from './exercises';
