import { randomUUID } from 'expo-crypto';

export const freshId = (): string => randomUUID();
