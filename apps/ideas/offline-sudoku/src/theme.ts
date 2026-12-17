import { Platform } from 'react-native';

export { dark, light, type Ink } from './palette';

export const digitFont = Platform.select({ ios: 'Georgia', android: 'serif', default: undefined });
