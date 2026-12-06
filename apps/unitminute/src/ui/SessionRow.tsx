import { formatSessionLabel, sessionUnits, type Session } from '../domain/index.ts';
import { Row } from './components';
import { count } from './format';
import { SessionChip } from './status';
import { SESSION_ICON } from './theme';

/** A session in a list: leading status symbol, client code, minutes and units, status chip. */
export function SessionRow({ session, onPress }: { session: Session; onPress: () => void }) {
  const u = sessionUnits(session, Date.now());
  const units = `${count(u.totalUnits)} ${u.totalUnits === 1 ? 'unit' : 'units'}`;
  const subtitle = `${session.date}  ·  ${count(u.timedMinutes)} min  ·  ${units}${u.resolved ? '' : '  ·  tie'}`;
  return (
    <Row
      icon={SESSION_ICON[session.status]}
      title={`${formatSessionLabel(session.number)}  ${session.clientCode}`}
      subtitle={subtitle}
      onPress={onPress}
      trailing={<SessionChip status={session.status} />}
      hint="Opens the session"
    />
  );
}
