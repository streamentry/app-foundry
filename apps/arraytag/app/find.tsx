import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { Scanner } from '../src/board/Scanner.tsx';
import { useStore } from '../src/keep/roofs.ts';
import { sayDay } from '../src/model/days.ts';
import { findSerial, LEAST_QUERY, type Hit } from '../src/model/find.ts';
import { readLabel } from '../src/model/label.ts';
import { MOST } from '../src/model/types.ts';
import { group, placeName, UNREADABLE } from '../src/model/words.ts';
import { Field, IconButton, Line } from '../src/ui/controls.tsx';
import { SIDE, useColors } from '../src/ui/look.ts';
import { Clear, Nothing } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';
import { useCount } from '../src/ui/useCount.ts';

export default function Find() {
  const p = useColors();
  const { jobs } = useStore();
  const tally = useCount();
  const [query, setQuery] = useState('');
  const [camera, setCamera] = useState(false);
  const [trouble, setTrouble] = useState('');
  const hits = useMemo(() => findSerial(jobs, query), [jobs, query]);
  const short = query.replace(/\s/g, '').length < LEAST_QUERY;

  const open = ({ jobId, key }: Hit): void => {
    tally('find');
    // The roof lies under the module, so that going back shows where it is.
    router.push({ pathname: '/roof', params: { id: jobId, at: key } });
    router.push({ pathname: '/module', params: { id: jobId, at: key } });
  };
  const line = (hit: Hit) => {
    const job = jobs.find((j) => j.id === hit.jobId);
    if (job === undefined) return null;
    const where = `${job.name}. ${placeName(job, hit.key)}`;
    return (
      <Line
        icon={hit.swap === null ? 'location' : 'history'}
        title={group(hit.serial)}
        detail={hit.swap === null ? where : `${where}. Replaced on ${sayDay(hit.swap.day)}`}
        onPress={() => open(hit)}
      />
    );
  };
  return (
    <Clear>
      <View style={{ paddingHorizontal: SIDE, gap: 10 }}>
        {camera ? (
          <Scanner
            paused={false}
            again={0}
            onClose={() => setCamera(false)}
            onCode={(raw, type) => {
              const read = readLabel(raw, type);
              setTrouble(read.ok ? '' : UNREADABLE[read.why]);
              if (read.ok) setQuery(read.serial);
            }}
          />
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Field
              code
              label="Last signs of a serial"
              value={query}
              maxLength={MOST.serial * 2}
              autoFocus
              onChangeText={(t) => {
                setQuery(t);
                setTrouble('');
              }}
            />
          </View>
          {camera ? null : (
            <IconButton icon="barcode" label="Scan with camera" onPress={() => setCamera(true)} />
          )}
        </View>
        {trouble === '' ? null : (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Icon name="info" size={18} color={p.warn} />
            <T as="small" tone="warn" style={{ flex: 1 }}>
              {trouble}
            </T>
          </View>
        )}
      </View>
      {hits.length > 0 ? (
        <View style={{ flex: 1, paddingHorizontal: SIDE }}>
          <FlashList
            data={hits}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(h, i) => `${i}:${h.jobId}:${h.key}`}
            renderItem={({ item }) => line(item)}
          />
        </View>
      ) : (
        <Nothing
          icon="search"
          line={short ? 'Three signs are enough' : 'No module here has these signs'}
        />
      )}
    </Clear>
  );
}
