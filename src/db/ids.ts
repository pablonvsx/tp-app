import { randomUUID } from 'expo-crypto';

/** A new v4 UUID for a row id. */
export function newId(): string {
  return randomUUID();
}
