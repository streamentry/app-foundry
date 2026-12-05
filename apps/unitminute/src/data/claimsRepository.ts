import { makeClaim, type Claim } from '../domain/index.ts';
import { getDB } from './db';
import { insertClaim, toClaim, type ClaimRow } from './rows';

export async function addClaim(claim: Claim): Promise<void> {
  const c = makeClaim(claim);
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => insertClaim(txn, c));
}

/** Reads the stored claim inside the transaction and applies a pure domain move, so the stored status decides what is allowed. */
export async function moveClaim(id: string, move: (stored: Claim) => Claim): Promise<Claim> {
  const db = await getDB();
  const out: { value: Claim | null } = { value: null };
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<ClaimRow>('SELECT * FROM claims WHERE id = ?', [id]);
    if (!row) throw new RangeError('That claim is no longer in your records');
    const next = move(toClaim(row));
    out.value = next;
    await txn.runAsync(
      'UPDATE claims SET status = ?, denial_reason = ?, appeal_by = ?, write_off_reason = ? WHERE id = ?',
      [next.status, next.denialReason, next.appealBy, next.writeOffReason, id],
    );
  });
  if (!out.value) throw new RangeError('That claim is no longer in your records');
  return out.value;
}

/** Callers must confirm with the user first. */
export async function deleteClaim(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM claims WHERE id = ?', [id]);
}
