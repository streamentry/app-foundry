import { deviceDecimalSeparator, displayEntry, formatTemp, formatTenths, spokenTemp, type TempScale } from '../domain/temperature.ts';

/** The device's decimal separator, read once. On-screen numbers follow it; stored data and exports keep ".". */
export const SEP = deviceDecimalSeparator();

export const showTemp = (tenthsC: number, scale: TempScale): string => formatTemp(tenthsC, scale, SEP);
export const sayTemp = (tenthsC: number, scale: TempScale): string => spokenTemp(tenthsC, scale, SEP);
export const showTenths = (tenths: number): string => formatTenths(tenths, SEP);
export const showEntry = (text: string): string => displayEntry(text, SEP);
