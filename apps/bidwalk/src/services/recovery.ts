import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import * as Sharing from 'expo-sharing';
import { DB_NAME } from '../data/schema';

/**
 * When the database cannot be opened, the owner can still save a copy of the raw file before a reset.
 * The copy is made in the cache and handed to the share sheet; nothing is sent by the app.
 */
export async function shareDatabaseCopy(): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const source = new File(new Directory(`file://${SQLite.defaultDatabaseDirectory}`), DB_NAME);
  if (!source.exists) throw new Error('There is no database file to copy.');
  const copy = new File(Paths.cache, 'bidwalk-database-copy.db');
  if (copy.exists) copy.delete();
  source.copy(copy);
  await Sharing.shareAsync(copy.uri, { mimeType: 'application/octet-stream', dialogTitle: 'Save database copy', UTI: 'public.data' });
}
