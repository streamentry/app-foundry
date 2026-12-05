import { deviceDecimalSeparator } from '../domain/decimalInput';
import { formatTenths } from '../domain/model';

const SEP = deviceDecimalSeparator();

/** formatTenths for on-screen text, in the device's number style. CSV and the report keep ".". */
export const displayTenths = (tenths: number): string => formatTenths(tenths, SEP);
