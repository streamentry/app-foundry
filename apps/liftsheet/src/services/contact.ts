import { Linking, Platform } from 'react-native';
import { customerMessage, smsUrl, telUrl, type EstimateLine, type Inspection, type Settings } from '../domain/index.ts';

/** Opens the phone app with the customer's number. Nothing is dialled until the owner confirms in the phone app. */
export async function callCustomer(phone: string): Promise<void> {
  const url = telUrl(phone);
  if (!url) throw new Error('This phone number has no digits to call.');
  await Linking.openURL(url);
}

/** Opens the messaging app with the estimate figures ready to edit. The owner sends it, or not. */
export async function textCustomer(inspection: Inspection, lines: readonly EstimateLine[], settings: Settings): Promise<void> {
  const body = customerMessage(inspection, lines, settings);
  await Linking.openURL(smsUrl(inspection.phone, body, Platform.OS === 'ios' ? 'ios' : 'android'));
}
