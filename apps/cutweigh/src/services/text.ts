import { Share } from 'react-native';

/** Hands plain text to the share sheet. True also when the owner closed it again; false when it did not open. */
export async function shareText(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}
