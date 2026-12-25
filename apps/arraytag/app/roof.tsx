import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Board, placeOf } from '../src/board/Board.tsx';
import { beginAt, FillTray } from '../src/board/FillTray.tsx';
import { IdleTray, type Tool } from '../src/board/IdleTray.tsx';
import { ShapeTray } from '../src/board/ShapeTray.tsx';
import { StringsTray } from '../src/board/StringsTray.tsx';
import { change } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { readKey } from '../src/model/board.ts';
import { checkJob } from '../src/model/checks.ts';
import { switchSpot, wire } from '../src/model/job.ts';
import { cornerRun, nextPlace } from '../src/model/run.ts';
import type { Way } from '../src/model/types.ts';
import { FIRST_WAY } from '../src/model/walk.ts';
import { Button, IconButton, Option, Options } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { SIDE, useColors } from '../src/ui/look.ts';
import { Clear, Nothing } from '../src/ui/Page.tsx';

const HINTS: Readonly<Record<Tool | 'none', string>> = {
  none: 'Opens the module',
  fill: 'Fills from here',
  strings: 'Adds to the string, or takes it off',
  shape: 'Removes the module, or puts it back',
};
const WIDE = 720;

export default function Roof() {
  const p = useColors();
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const asked = useLocalSearchParams<{ id: string; face?: string; at?: string; n?: string }>();
  const job = useJob(asked.id);
  const [tool, setTool] = useState<Tool | null>(null);
  const [zoom, setZoom] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);
  const [at, setAt] = useState<string | undefined>(asked.at);
  const [faceId, setFaceId] = useState(asked.face ?? readKey(asked.at ?? '')?.faceId);
  const [way, setWay] = useState<Way | null>(null);

  // Coming back here from the checks or a search with another place.
  const link = [asked.face, asked.at, asked.n].join('|');
  const [followed, setFollowed] = useState(link);
  if (followed !== link) {
    setFollowed(link);
    setAt(asked.at);
    setFaceId(asked.face ?? readKey(asked.at ?? '')?.faceId ?? faceId);
    if (asked.at !== undefined) setTool(null);
  }

  const face = job?.faces.find((f) => f.id === faceId) ?? job?.faces[0];
  const checks = useMemo(() => (job === undefined ? [] : checkJob(job)), [job]);
  const walk = way ?? face?.run?.way ?? FIRST_WAY;

  useFocusEffect(
    useCallback(() => {
      // Android's back button puts the tool down first.
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        setTool(null);
        return tool !== null;
      });
      return () => back.remove();
    }, [tool]),
  );

  // The panes keep one function for good, so that they are not all drawn again. It looks up what is current.
  const tap = useRef<(key: string) => void>(() => undefined);
  useEffect(() => {
    tap.current = (key) => {
      const place = placeOf(key);
      if (job === undefined || face === undefined || place === null) return;
      setAt(undefined);
      if (tool === 'fill') beginAt(job, face, place.row, place.col, walk);
      else if (tool === 'shape') change(job.id, (j, now) => switchSpot(j, face.id, place, now));
      else if (tool === 'strings') {
        if (chosen !== null) change(job.id, (j, now) => wire(j, chosen, key, now));
      } else router.push({ pathname: '/module', params: { id: job.id, at: key } });
    };
  });
  const onPane = useCallback((key: string) => tap.current(key), []);

  if (job === undefined) return <Gone />;
  const next = tool === 'fill' && face !== undefined ? nextPlace(face) : null;
  const pick = (to: Tool): void => {
    setTool(to);
    setAt(undefined);
    if (to === 'strings' && !job.strands.some((s) => s.id === chosen))
      setChosen(job.strands[0]?.id ?? null);
    if (to === 'fill' && face?.run === null)
      change(job.id, (j, now) => cornerRun(j, face.id, walk, now));
  };
  const goFace = (id: string): void => {
    setFaceId(id);
    setAt(undefined);
    setWay(null);
  };
  const wide = window.width >= WIDE && window.width > window.height;

  return (
    <Clear>
      <Stack.Screen
        options={{
          title: job.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon={checks.length === 0 ? 'done' : 'warning'}
                label={`Checks: ${checks.length}`}
                onPress={() => router.push({ pathname: '/checks', params: { id: job.id } })}
              />
              <IconButton
                icon="share"
                label="Hand over"
                onPress={() => router.push({ pathname: '/give', params: { id: job.id } })}
              />
            </View>
          ),
        }}
      />
      {face === undefined ? (
        <Nothing icon="home" line="No roof drawn yet">
          <Button
            look="main"
            icon="add"
            label="Add face"
            onPress={() => router.push({ pathname: '/face-edit', params: { id: job.id } })}
          />
          <Button
            icon="edit"
            label="Edit job"
            onPress={() => router.push({ pathname: '/job-edit', params: { id: job.id } })}
          />
        </Nothing>
      ) : (
        <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: SIDE }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                <Options label="Roof faces">
                  {job.faces.map((f) => (
                    <Option
                      key={f.id}
                      label={f.name}
                      chosen={f.id === face.id}
                      onPress={() => goFace(f.id)}
                    />
                  ))}
                </Options>
              </ScrollView>
              <IconButton
                icon="add"
                label="Add roof face"
                onPress={() => router.push({ pathname: '/face-edit', params: { id: job.id } })}
              />
            </View>
            <Board
              job={job}
              face={face}
              checks={checks}
              zoom={zoom}
              onZoom={setZoom}
              next={next}
              look={next ?? placeOf(at)}
              shaping={tool === 'shape'}
              hint={HINTS[tool ?? 'none']}
              onPane={onPane}
            />
          </View>
          <View
            style={{
              width: wide ? 360 : undefined,
              maxHeight: wide ? undefined : '62%',
              backgroundColor: p.sheet,
              borderTopWidth: wide ? 0 : 1,
              borderStartWidth: wide ? 1 : 0,
              borderColor: p.line,
            }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 12, padding: SIDE, paddingBottom: inset.bottom + 12 }}
            >
              {tool === null ? (
                <IdleTray
                  job={job}
                  checks={checks.length}
                  zoom={zoom}
                  onZoom={setZoom}
                  onTool={pick}
                />
              ) : (
                <>
                  {tool === 'fill' ? (
                    <FillTray
                      key={face.id}
                      job={job}
                      face={face}
                      way={walk}
                      onWay={setWay}
                      onFace={(id) => {
                        goFace(id);
                        if (job.faces.find((f) => f.id === id)?.run === null)
                          change(job.id, (j, now) => cornerRun(j, id, walk, now));
                      }}
                      onShow={(key) =>
                        router.push({ pathname: '/module', params: { id: job.id, at: key } })
                      }
                    />
                  ) : tool === 'strings' ? (
                    <StringsTray
                      job={job}
                      face={face}
                      way={walk}
                      onWay={setWay}
                      chosen={chosen}
                      onChoose={setChosen}
                    />
                  ) : (
                    <ShapeTray job={job} face={face} />
                  )}
                  <Button
                    icon="done"
                    label="Done"
                    spoken="Done, put the tool down"
                    onPress={() => setTool(null)}
                  />
                </>
              )}
            </ScrollView>
          </View>
        </View>
      )}
    </Clear>
  );
}
