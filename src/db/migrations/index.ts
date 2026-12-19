import type { Migration } from '../migrate';
import { initialSchema } from './001-initial-schema';

/** Ordered by version. Never edit an applied migration: append a new one. */
export const migrations: readonly Migration[] = [initialSchema];
