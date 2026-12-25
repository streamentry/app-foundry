/* eslint-disable @typescript-eslint/no-require-imports -- Metro finds pictures of the app only through require(). */
import type { ImageSourcePropType } from 'react-native';

/** Drawn pictures of the made-up hires. Loaded only by a build with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_PICTURES: Readonly<Record<string, ImageSourcePropType>> = {
  'digger-controls-out': require('../../assets/demo/digger-controls-out.jpg'),
  'digger-front-back': require('../../assets/demo/digger-front-back.jpg'),
  'digger-front-out': require('../../assets/demo/digger-front-out.jpg'),
  'digger-fuel-out': require('../../assets/demo/digger-fuel-out.jpg'),
  'digger-hours-out': require('../../assets/demo/digger-hours-out.jpg'),
  'digger-left-back': require('../../assets/demo/digger-left-back.jpg'),
  'digger-left-out': require('../../assets/demo/digger-left-out.jpg'),
  'digger-rear-back': require('../../assets/demo/digger-rear-back.jpg'),
  'digger-rear-out': require('../../assets/demo/digger-rear-out.jpg'),
  'digger-right-back': require('../../assets/demo/digger-right-back.jpg'),
  'digger-right-out': require('../../assets/demo/digger-right-out.jpg'),
  'digger-wear-back': require('../../assets/demo/digger-wear-back.jpg'),
  'digger-wear-out': require('../../assets/demo/digger-wear-out.jpg'),
  'sander-cable-back': require('../../assets/demo/sander-cable-back.jpg'),
  'sander-cable-out': require('../../assets/demo/sander-cable-out.jpg'),
  'sander-drum-back': require('../../assets/demo/sander-drum-back.jpg'),
  'sander-drum-out': require('../../assets/demo/sander-drum-out.jpg'),
  'sander-side-back': require('../../assets/demo/sander-side-back.jpg'),
  'sander-side-out': require('../../assets/demo/sander-side-out.jpg'),
  'trailer-floor-out': require('../../assets/demo/trailer-floor-out.jpg'),
  'trailer-front-out': require('../../assets/demo/trailer-front-out.jpg'),
  'trailer-left-out': require('../../assets/demo/trailer-left-out.jpg'),
  'trailer-rear-out': require('../../assets/demo/trailer-rear-out.jpg'),
};
