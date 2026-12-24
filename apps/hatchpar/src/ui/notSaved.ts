import { Alert } from 'react-native';

/** The device refused the write, so nothing changed on screen or on disk. */
export const notSaved = (): void => Alert.alert('Not saved', 'Free up storage on this device, then try again.');
