import { router } from 'expo-router';
import { dayOf } from '../logic/day.ts';
import { oneAtATime } from '../logic/pace.ts';
import { dayFor, pull, stepOf, type Core } from '../logic/shop.ts';
import { act } from '../keep/act.ts';
import { PushButton } from '../ui/Press.tsx';

/** Shared by all tags: the next one slides under the thumb when this one leaves. */
const free = oneAtATime(500);

/** The one thing to do next with an open core. Closed cores have none. */
export function NextStep({
  core,
  main = false,
  onMoved,
}: {
  core: Core;
  main?: boolean;
  onMoved?: (core: Core) => void;
}) {
  const step = stepOf(core);
  const look = main ? 'hazard' : 'outline';
  const load = (): void => {
    if (!free(Date.now())) return;
    const today = dayOf(new Date());
    if (act((shop) => pull(shop, core.id, dayFor(core, today), today))) onMoved?.(core);
  };
  if (step === 'job')
    return (
      <PushButton
        label="In the van"
        icon="truck"
        look={look}
        wide={main}
        spoken={`Move ${core.part} to the van`}
        onPress={load}
      />
    );
  if (step === 'van')
    return (
      <PushButton
        label="Hand over"
        icon="storefront"
        look={look}
        wide={main}
        spoken={`Hand over ${core.part}`}
        onPress={() => router.navigate({ pathname: '/hand-over', params: { ids: core.id } })}
      />
    );
  if (step === 'credit')
    return (
      <PushButton
        label="Credited"
        icon="check"
        look={look}
        wide={main}
        spoken={`Enter the credit for ${core.part}`}
        onPress={() => router.navigate({ pathname: '/credit', params: { id: core.id } })}
      />
    );
  return null;
}
