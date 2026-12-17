/** Spoken after a save, e.g. "HbA1c 5.7 % saved for 3 Mar 2026". An empty unit is left out. */
export function savedAnnouncement(testName: string, valueText: string, unit: string, dateText: string): string {
  const head = [testName, valueText, unit].map((part) => part.trim()).filter((part) => part !== '').join(' ');
  const day = dateText.trim();
  return `${head} saved${day === '' ? '' : ` for ${day}`}`;
}
