// The app's tables, registered with the sync engine.
import { defineCollection } from './store.js';
import { normRoutine, normGoal } from './model.js';

export const routines = defineCollection('routines', { norm: normRoutine });
export const goals = defineCollection('goals', { norm: normGoal });
export const bySort = (a, b) => a.sort - b.sort;
