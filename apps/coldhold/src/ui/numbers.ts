import { t } from '../i18n';
import { deviceDecimalSeparator, differenceIn, displayEntry, formatTemp, formatTenths, spokenEntry, spokenTemp, toScale, type TempScale } from '../domain/temperature.ts';

/** The device's decimal separator, read once. On-screen numbers follow it; stored data and exports keep ".". */
export const SEP = deviceDecimalSeparator();

/** A real minus sign and left-to-right isolation, so "−18.0°C" never reorders inside right-to-left text. */
const typeset = (text: string): string => `\u2066${text.replace('-', '\u2212')}\u2069`;

export const showTemp = (tenthsC: number, scale: TempScale): string => typeset(formatTemp(tenthsC, scale, SEP));
export const sayTemp = (tenthsC: number, scale: TempScale): string => spokenTemp(tenthsC, scale, SEP, t);
export const showTenths = (tenths: number): string => formatTenths(tenths, SEP);
export const sayEntry = (text: string, scale: TempScale): string => spokenEntry(text, scale, SEP, t) ?? t('keypad.none');
export const showEntry = (text: string): string => typeset(displayEntry(text, SEP));

export const showDifference = (tenthsC: number, scale: TempScale): string => typeset(`${formatTenths(differenceIn(tenthsC, scale), SEP)}°${scale}`);

/** Entry text a limit field shows for a stored value. */
export const limitEntry = (tenthsC: number | null, scale: TempScale): string => (tenthsC === null ? '' : showTenths(toScale(tenthsC, scale)));
