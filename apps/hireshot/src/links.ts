import { Alert, Linking } from 'react-native';

const APPS = 'https://runlumi.app/apps';
export const LINKS = {
  support: `${APPS}/hireshot/support/`,
  privacy: `${APPS}/hireshot/privacy/`,
  terms: `${APPS}/terms/`,
} as const;

export const openLink = (url: string): void => {
  Linking.openURL(url).catch(() => Alert.alert('No browser opened', url));
};
export const openPhoneSettings = (): void => {
  Linking.openSettings().catch(() =>
    Alert.alert('Settings did not open', 'Open the phone settings and look for Hireshot.'),
  );
};
