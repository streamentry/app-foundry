import { randomUUID } from 'expo-crypto';

/** An id for a new record, made on the phone. */
export const newId = (): string => randomUUID();
