import { Alert, Linking } from 'react-native';

const SITE = 'https://runlumi.app/apps';
export const PAGES = {
  help: `${SITE}/coreturn/support/`,
  privacy: `${SITE}/coreturn/privacy/`,
  runlumiPrivacy: `${SITE}/privacy/`,
  terms: `${SITE}/terms/`,
} as const;

export function visit(page: keyof typeof PAGES): void {
  Linking.openURL(PAGES[page]).catch(() => Alert.alert('No browser opened', PAGES[page]));
}
