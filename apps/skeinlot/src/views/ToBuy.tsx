import { useMemo } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useTrack } from '@foundry/telemetry';
import { shoppingCsv } from '../domain/csv.ts';
import { shoppingList, type ShoppingLine } from '../domain/stash.ts';
import type { Need, Project, Yarn } from '../domain/types.ts';
import { handOver } from '../services/copies.ts';
import { useKept } from '../state/keep.ts';
import { ALERT, BUY, DO, PROJECT, SETTINGS, shoppingText, SPOKEN } from '../strings.ts';
import { Band } from '../ui/Band.tsx';
import { Blank } from '../ui/Blank.tsx';
import { choose, tell } from '../ui/confirm.ts';
import { useBigText, useEdges } from '../ui/look.ts';
import { Foot } from '../ui/Page.tsx';
import { MainButton, SoftButton } from '../ui/press.tsx';
import { Dab } from '../ui/Skeins.tsx';
import { Words } from '../ui/Words.tsx';

type Row = { line: ShoppingLine; need: Need; yarn: Yarn; project: Project };

function BuyBand({ row: { line, need, yarn, project } }: { row: Row }) {
  const big = useBigText();
  const [what, or] = BUY.line(line, need);
  const shelve = (add: number, id?: string): void =>
    router.push({
      pathname: '/lot-edit',
      params: { yarnId: yarn.id, add: String(add), ...(id === undefined ? {} : { id }) },
    });
  const bought = (): void => {
    const { matchLotId, matchDyeLot, buySameLot, buyNewLot } = line;
    if (matchLotId === null || matchDyeLot === null || buySameLot === null)
      return shelve(buyNewLot);
    // A project that was begun needs its own lot. Otherwise either way was on offer, so it has to be asked.
    if (need.used > 0) return shelve(buySameLot, matchLotId);
    choose(ALERT.whichLot(yarn.name), [
      { text: ALERT.oldLot(matchDyeLot), go: () => shelve(buySameLot, matchLotId) },
      { text: ALERT.newLot, go: () => shelve(buyNewLot) },
    ]);
  };
  return (
    <Band>
      <View style={{ flexDirection: big ? 'column' : 'row', gap: 14 }}>
        <Dab shade={yarn.shade} />
        <View style={{ flex: big ? undefined : 1, gap: 2 }}>
          <Words set="answer">{what}</Words>
          {or ? <Words tone="soft">{or}</Words> : null}
          <Words set="name" style={{ marginTop: 6 }}>
            {yarn.name}
          </Words>
          {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          <Words set="small" tone="soft">
            {BUY.forProject(project.name)}
          </Words>
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        <SoftButton
          label={DO.bought}
          spoken={SPOKEN.bought(yarn.name)}
          icon="check"
          onPress={bought}
        />
      </View>
    </Band>
  );
}

const Space = () => <View style={{ height: 14 }} />;

export function ToBuy({ onPlan }: { onPlan: () => void }) {
  const { stash } = useKept();
  const edges = useEdges();
  const track = useTrack();
  const rows = useMemo((): Row[] => {
    const needs = new Map(stash.needs.map((n) => [n.id, n]));
    const yarns = new Map(stash.yarns.map((y) => [y.id, y]));
    const projects = new Map(stash.projects.map((p) => [p.id, p]));
    return shoppingList(stash).flatMap((line) => {
      const [need, yarn, project] = [
        needs.get(line.needId),
        yarns.get(line.yarnId),
        projects.get(line.projectId),
      ];
      return need && yarn && project ? [{ line, need, yarn, project }] : [];
    });
  }, [stash]);

  if (rows.length === 0)
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Blank words={stash.projects.length === 0 ? BUY.nobody : BUY.empty}>
          <SoftButton label={PROJECT.see} icon="list" onPress={onPlan} />
        </Blank>
      </ScrollView>
    );
  const shareText = (): void => {
    track('feature_used', { feature: 'list_text' });
    Share.share({ message: shoppingText(stash) }).catch(() => tell(SETTINGS.noShare));
  };
  const shareCsv = async (): Promise<void> => {
    track('feature_used', { feature: 'list_csv' });
    if (!(await handOver('to-buy', 'csv', shoppingCsv(stash)))) tell(SETTINGS.noShare);
  };
  return (
    <>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.need.id}
        renderItem={({ item }) => <BuyBand row={item} />}
        ItemSeparatorComponent={Space}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={[edges, { paddingVertical: 12 }]}>
            <Words set="small" tone="soft">
              {BUY.note}
            </Words>
          </View>
        }
      />
      <Foot>
        <MainButton label={DO.shareList} icon="share" onPress={shareText} />
        <SoftButton label={DO.shareCsv} icon="exportTable" onPress={() => void shareCsv()} />
      </Foot>
    </>
  );
}
