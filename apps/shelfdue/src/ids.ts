import { randomUUID } from 'expo-crypto';

/** An id for a new record. Made on the device; it never leaves it except in the owner's own backup. */
export const newId = (): string => randomUUID();
