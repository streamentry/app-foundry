import { router } from 'expo-router';

/** Back to the yard with one view or one station on it. The stamp makes a second request for the same one count. */
export const showYard = (what: { readonly view?: string; readonly station?: string }): void =>
  router.dismissTo({ pathname: '/', params: { ...what, asked: String(Date.now()) } });
