/** Plain-text summary of one check for the system share sheet. Every figure carries its formula working. */
import { computeResults, resultFor, type CalcResult } from './calc.ts';
import { KIND_LABELS, METERING_LABELS, type Equipment, type Visit } from './model.ts';
import { displayTenths, toDisplayTemp, UNIT_LABEL, type TempUnit } from './units.ts';

function resultLines(r: CalcResult, unitLabel: string): string[] {
  const head = r.shown === null ? `${r.label}: ${r.needs ?? ''}` : `${r.label}: ${displayTenths(r.shown)} ${unitLabel}  ${r.word}`;
  const lines = [head.trim(), `  ${r.formula}`];
  if (r.working) lines.push(`  ${r.working}`);
  if (r.targetText) lines.push(`  ${r.targetText}`);
  return lines;
}

export function visitShareText(equipment: Equipment, visit: Visit, unit: TempUnit): string {
  const u = UNIT_LABEL[unit];
  const t = (v: number | null): string => (v === null ? '—' : `${displayTenths(toDisplayTemp(v, unit))} ${u}`);
  const r = visit.reading;
  const results = computeResults(r, visit.targets, unit);
  const unitLine = [KIND_LABELS[equipment.kind], equipment.refrigerant, METERING_LABELS[equipment.metering]].filter(Boolean).join(' · ');
  const lines = [
    `CoilNote check: ${equipment.name}${equipment.site ? ` (${equipment.site})` : ''}`,
    `Date: ${visit.visitedOn}`,
    unitLine,
    [equipment.make, equipment.model, equipment.serial ? `serial ${equipment.serial}` : ''].filter(Boolean).join(' '),
    '',
    'LOW SIDE',
    `Suction saturation: ${t(r.suctionSat)}`,
    `Suction line: ${t(r.suctionLine)}`,
    ...resultLines(resultFor(results, 'superheat'), u),
    '',
    'HIGH SIDE',
    `Liquid saturation: ${t(r.liquidSat)}`,
    `Liquid line: ${t(r.liquidLine)}`,
    ...resultLines(resultFor(results, 'subcooling'), u),
    '',
    'AIR SIDE',
    `Return air: ${t(r.returnAir)}`,
    `Supply air: ${t(r.supplyAir)}`,
    ...resultLines(resultFor(results, 'split'), u),
  ];
  if (r.ambient !== null) lines.push('', `Outdoor ambient: ${t(r.ambient)}`);
  if (visit.addedTenths !== null) lines.push(`Refrigerant added: ${displayTenths(visit.addedTenths)} ${visit.addedUnit}`);
  if (visit.notes) lines.push('', `Notes: ${visit.notes}`);
  lines.push('', 'Figures are arithmetic on the values entered. Targets are the owner\'s own.');
  return lines.filter((line, i, all) => !(line === '' && all[i - 1] === '')).join('\n');
}

