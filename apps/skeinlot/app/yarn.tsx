import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { shownLength } from '../src/domain/settings.ts';
import { shelfOf, type ShelfLot } from '../src/domain/shelf.ts';
import { formatSkeins, metresFor } from '../src/domain/stash.ts';
import type { Yarn } from '../src/domain/types.ts';
import { useKept } from '../src/state/keep.ts';
import { DO, lotName, skeins, SPOKEN, YARN } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { Blank } from '../src/ui/Blank.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { TOUCH, useInk } from '../src/ui/look.ts';
import { Aside, Page } from '../src/ui/Page.tsx';
import { IconButton, MainButton, SoftButton } from '../src/ui/press.tsx';
import { Dab, SkeinStrip } from '../src/ui/Skeins.tsx';
import { Words } from '../src/ui/Words.tsx';

function LotBand({ row: { lot, held, free }, yarn }: { row: ShelfLot; yarn: Yarn }) {
  const ink = useInk();
  const { stash } = useKept();
  const holders = stash.holds
    .filter((h) => h.lotId === lot.id)
    .flatMap((h) => {
      const need = stash.needs.find((n) => n.id === h.needId);
      const project = stash.projects.find((p) => p.id === need?.projectId);
      return project ? [{ hold: h, project }] : [];
    });
  return (
    <Band>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="tag" size={18} color={ink.soft} />
        <Words set="name" style={{ flex: 1 }}>
          {lotName(lot.dyeLot)}
        </Words>
        <IconButton
          icon="edit"
          label={SPOKEN.editLot(lot.dyeLot)}
          onPress={() =>
            router.push({ pathname: '/lot-edit', params: { yarnId: yarn.id, id: lot.id } })
          }
        />
      </View>
      <SkeinStrip tall onHand={lot.onHand} held={held} shade={yarn.shade} most={8} />
      <Words>{YARN.freeAndHeld(free, held)}</Words>
      {holders.map(({ hold, project }) => (
        <Pressable
          key={hold.id}
          accessibilityRole="button"
          accessibilityLabel={`${project.name}, ${skeins(hold.amount)}`}
          onPress={() => router.push({ pathname: '/project', params: { id: project.id } })}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            minHeight: TOUCH,
            backgroundColor: pressed ? ink.rule : 'transparent',
          })}
        >
          <Icon name="pin" size={18} color={ink.madder} />
          <Words style={{ flex: 1 }}>{project.name}</Words>
          <Words set="action">{formatSkeins(hold.amount)}</Words>
          <Icon name="chevronRight" size={16} color={ink.soft} />
        </Pressable>
      ))}
    </Band>
  );
}

export default function YarnPage() {
  const ink = useInk();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stash, settings } = useKept();
  const row = shelfOf(stash).find((r) => r.yarn.id === id);
  if (!row) return <Gone />;
  const { yarn, lots, onHand, free } = row;
  const metres = metresFor(free, yarn.metresPerSkein);
  const label = [
    yarn.metresPerSkein === null
      ? null
      : `${YARN.lengthOf(shownLength(yarn.metresPerSkein, settings.unit), settings.unit)} ${YARN.perSkein}`,
    yarn.gramsPerSkein === null ? null : `${YARN.weight(yarn.gramsPerSkein)} ${YARN.perSkein}`,
  ].filter((t) => t !== null);
  const addLot = (): void => router.push({ pathname: '/lot-edit', params: { yarnId: yarn.id } });
  return (
    <Page
      foot={lots.length > 0 ? <MainButton label={DO.addLot} icon="add" onPress={addLot} /> : null}
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label={SPOKEN.editYarn}
              onPress={() => router.push({ pathname: '/yarn-edit', params: { id: yarn.id } })}
            />
          ),
        }}
      />
      <Aside>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Dab shade={yarn.shade} size={44} />
          <View style={{ flex: 1 }}>
            <Words set="title" accessibilityRole="header">
              {yarn.name}
            </Words>
            {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: 8,
            marginTop: 8,
          }}
        >
          <Words set="figure">{formatSkeins(free)}</Words>
          <Words>{YARN.freeOf(free, onHand)}</Words>
        </View>
        {metres === null || metres === 0 ? null : (
          <Words tone="soft">
            {YARN.lengthFree(YARN.lengthOf(shownLength(metres, settings.unit), settings.unit))}
          </Words>
        )}
        {label.length > 0 ? (
          <Words set="small" tone="soft">
            {label.join(' · ')}
          </Words>
        ) : null}
        {yarn.place.trim() ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="archive" size={15} color={ink.soft} />
            <Words set="small" tone="soft" style={{ flexShrink: 1 }}>
              {yarn.place}
            </Words>
          </View>
        ) : null}
        {yarn.note.trim() ? <Words tone="soft">{yarn.note}</Words> : null}
      </Aside>
      {lots.length === 0 ? (
        <Blank words={YARN.empty}>
          <MainButton label={DO.addLot} icon="add" onPress={addLot} />
        </Blank>
      ) : null}
      {lots.map((l) => (
        <LotBand key={l.lot.id} row={l} yarn={yarn} />
      ))}
      <Aside>
        <SoftButton
          tone="soft"
          label={DO.duplicate}
          icon="add"
          onPress={() => router.push({ pathname: '/yarn-edit', params: { from: yarn.id } })}
        />
      </Aside>
    </Page>
  );
}
