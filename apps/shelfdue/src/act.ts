import { Alert } from 'react-native';
import type { Shop } from './domain/types.ts';
import { refreshNudges } from './services/nudges.ts';
import { getSnapshot, setShop } from './store.ts';
import { notSaved } from './ui/notSaved.ts';

/** Applies one change to what is saved now. A refused change is explained and nothing moves. */
export function act(change: (shop: Shop) => Shop): boolean {
  if (getSnapshot().blocked) {
    Alert.alert(
      'Not saved',
      'The saved log could not be read. Choose Start empty on the first screen.',
    );
    return false;
  }
  let next: Shop;
  try {
    next = change(getSnapshot().shop);
  } catch (e) {
    Alert.alert('Not saved', e instanceof RangeError ? e.message : 'Try again.');
    return false;
  }
  if (!setShop(next)) {
    notSaved();
    return false;
  }
  refreshNudges();
  return true;
}
