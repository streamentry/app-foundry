import * as Haptics from 'expo-haptics';

/** Haptics are an enhancement only: a failed call is ignored and never blocks conversion. */
const ignore = (): void => undefined;

/** A category, unit, swap or setting changed. Never fired per digit (too frequent). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}
