import { deviceDecimalSeparator, formatTenths } from '../domain';

const SEP = deviceDecimalSeparator();

/** formatTenths for on-screen text, in the device's number style. CSV keeps the canonical form. */
export const displayTenths = (tenths: number): string => formatTenths(tenths, SEP);
