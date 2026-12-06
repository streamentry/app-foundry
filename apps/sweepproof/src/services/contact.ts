import * as Linking from 'expo-linking';
import { mailUrl, smsUrl, telUrl } from '../domain/index.ts';

async function open(url: string): Promise<void> {
  if (!(await Linking.canOpenURL(url))) throw new Error('This device cannot open that link.');
  await Linking.openURL(url);
}

export async function callPhone(phone: string): Promise<void> {
  const url = telUrl(phone);
  if (!url) throw new Error('There is no phone number to call.');
  await open(url);
}

export const textTo = (phone: string, body: string): Promise<void> => open(smsUrl(phone, body));
export const emailTo = (address: string, subject: string, body: string): Promise<void> => open(mailUrl(address, subject, body));
export const openWeb = (url: string): Promise<void> => open(url);
