import { Alert, Linking } from 'react-native';
import { takePicture } from '../phone/pictures.ts';
import type { Picture } from '../yard/types.ts';

/** Fetches a picture and says in words why there is none. Null when the owner backed out or it did not work. */
export async function getPicture(
  from: 'camera' | 'library',
  edge: number,
): Promise<Picture | null> {
  const taken = await takePicture(from, edge);
  if (typeof taken !== 'string') return taken;
  if (taken === 'refused')
    Alert.alert('No camera', 'Zoneflag may not use the camera. Choose a photo, or allow it.', [
      { text: 'OK', style: 'cancel' },
      { text: 'Open settings', onPress: () => void Linking.openSettings() },
    ]);
  if (taken === 'failed')
    Alert.alert(
      'No picture',
      'It could not be read or stored. Try another one, or make some room.',
    );
  return null;
}
