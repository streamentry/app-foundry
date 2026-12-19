/** The sentence read aloud after a room is saved. */
export function roomSavedAnnouncement(roomName: string, areaText: string, totalText: string): string {
  const name = roomName.trim() || 'Room';
  return `${name} saved. ${areaText} paintable. Quote total ${totalText}.`;
}
