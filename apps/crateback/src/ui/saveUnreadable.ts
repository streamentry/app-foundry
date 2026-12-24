import { Alert } from 'react-native';
import { shareUnreadable } from '../services/files.ts';
import { unreadableText } from '../store.ts';

/** Hands over the rows the app could not read, as they are. Restore does not take this file; a person can read it. */
export function saveUnreadable(): void {
  const text = unreadableText();
  if (text === null) return Alert.alert('Nothing to save', 'The phone would not open the book.');
  shareUnreadable(text).catch(() =>
    Alert.alert('Not saved', 'The share sheet did not open. Try again.'),
  );
}
