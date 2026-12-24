import { Alert } from 'react-native';
import type { Truck } from './domain/types.ts';
import { refreshNudge } from './services/nudges.ts';
import { getSnapshot, setTruck } from './store.ts';
import { notSaved } from './ui/notSaved.ts';

/** Applies one change to what is saved now. A refused change is explained and nothing moves. */
export function act(change: (t: Truck) => Truck): boolean {
  let next: Truck;
  try {
    next = change(getSnapshot().truck);
  } catch (e) {
    Alert.alert('Not saved', e instanceof RangeError ? e.message : 'Try again.');
    return false;
  }
  if (!setTruck(next)) { notSaved(); return false; }
  refreshNudge();
  return true;
}
