import { type Claim } from '../domain/index.ts';
import { Row } from './components';
import { appealLine } from './claimText';
import { money } from './format';
import { ClaimChip } from './status';
import { CLAIM_ICON } from './theme';

export function ClaimRow({ claim, currency, today, onPress }: { claim: Claim; currency: string; today: string; onPress: () => void }) {
  const line = appealLine(claim, today);
  const base = `${claim.clientCode}  ·  service ${claim.dateOfService}`;
  return (
    <Row
      icon={CLAIM_ICON[claim.status]}
      title={`${claim.payer}  ${money(claim.amountMinor, currency)}`}
      subtitle={line ? `${base}\n${line}` : base}
      onPress={onPress}
      trailing={<ClaimChip status={claim.status} />}
      hint="Opens the claim"
    />
  );
}
