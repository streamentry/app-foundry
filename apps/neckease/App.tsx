import React, { useEffect } from 'react';
import { View, Text, AppState } from 'react-native';
import { TelemetryProvider } from '@foundry/telemetry';
import {
  Page,
  Button,
  Choice,
  Archive,
  Daily,
  useReminder,
  styles as s,
  useLocal,
  useClock,
} from './src/ui';
import { finish, useKeepAwake } from './src/device';
import { credit } from './src/time';
import { initial, advance, stage } from './src/core';
function shape(
  left: number,
  top: number,
  width: number,
  height: number,
  backgroundColor: string,
  borderRadius = 30,
  angle = 0,
) {
  return (
    <View
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        backgroundColor,
        borderRadius,
        transform: [{ rotate: angle + 'deg' }],
      }}
    />
  );
}
function Portrait({ direction }: { direction: number }) {
  const p = '#502541',
    skin = '#c37b69',
    x = direction * 14;
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: '#f3dfe0',
        borderRadius: 80,
        overflow: 'hidden',
      }}
    >
      <View style={{ width: 220, height: 163 }}>
        {shape(36, 7, 148, 148, '#eac7c7', 80)}
        {shape(22, 116, 176, 93, p, 48)}
        {shape(92, 77, 36, 57, skin)}
        {shape(68, 16, 84, 80, p, 44)}
        {shape(77 + x, 35, 66, 70, skin, 35)}
        {shape(71 + x, 24, 70, 31, p, 24, -12)}
        {shape(90 + 1.7 * x, 67, 11, 3, p)}
        {shape(118 + 1.7 * x, 67, 11, 3, p)}
        {shape(104 + 2 * x, 72, 12, 10, '#a55d58')}
        {shape(103 + 1.6 * x, 89, 14, 2, p)}
        {direction !== 0 && (
          <Text
            style={{
              fontSize: 38,
              color: p,
              position: 'absolute',
              left: direction < 0 ? 11 : 174,
              top: 40,
            }}
          >
            {direction < 0 ? '←' : '→'}
          </Text>
        )}
      </View>
    </View>
  );
}
function Hold({ ended, cancel }: { ended: boolean; cancel: () => void }) {
  useKeepAwake();
  useEffect(() => {
    if (ended) finish();
  }, [ended]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && !ended) cancel();
    });
    return () => sub.remove();
  }, [ended, cancel]);
  return null;
}
export default function App() {
  const { data: d, update, error, setError } = useLocal(initial),
    now = useClock();
  const home = d.index < 0,
    over = d.index === d.cycles * 2 + 1,
    step = stage(d),
    chest = step === 'Open chest',
    ended = !!d.end && now >= d.end;
  const reset = (index: number, save = false) =>
    update({
      ...d,
      index,
      done: 0,
      end: 0,
      history: save ? credit(d.history, Date.now()) : d.history,
    });
  const daily = new Date();
  daily.setHours(d.hour, 0, 0, 0);
  useReminder(d.on, daily.getTime(), 'Ready for a gentle practice?', setError, true);
  return (
    <TelemetryProvider>
      <Page
        screen={String(d.index)}
        show={home}
        error={error}
        settings={
          <>
            <Text style={s.title}>Your practice</Text>
            <Daily hour={d.hour} on={d.on} change={(hour, on) => update({ ...d, hour, on })} />
            <Archive data={d} reset={() => update({ ...d, history: [] })} />
          </>
        }
      >
        {over ? (
          <>
            <Text style={s.title}>{d.done ? 'Well done' : 'Session ended'}</Text>
            <Text style={s.text}>Completed · {d.done} holds</Text>
            <Button
              primary
              label={d.done ? 'Save session' : 'Return home'}
              act={() => reset(-1, !!d.done)}
            />
            <Button label="Restart" act={() => reset(0)} />
          </>
        ) : (
          <>
            <Portrait direction={home || chest || ended ? 0 : step === 'Turn left' ? -1 : 1} />
            {home ? (
              <>
                <Text style={s.title}>A quiet reset</Text>
                <Text style={s.text}>
                  Turn left and right at your own pace. Finish with a gentle chest opening.
                </Text>
                <Text style={s.tag}>ROUNDS BEFORE CHEST OPENING</Text>
                <Choice
                  values={[1, 2, 3]}
                  value={d.cycles}
                  select={(cycles) => update({ ...d, cycles })}
                />
              </>
            ) : (
              <>
                <Text style={s.tag}>
                  STEP {d.index + 1} OF {2 * d.cycles + 1}
                </Text>
                <Text style={s.title}>{ended ? 'Return to centre' : step}</Text>
                <Text style={s.text}>
                  {ended
                    ? 'Relax and breathe before continuing.'
                    : chest
                      ? 'Rest arms by your sides. Draw shoulders back and down. Gently lift your chest.'
                      : 'Relax your shoulders. Keep your head level. Slowly turn to your ' +
                        (step === 'Turn left' ? 'left' : 'right') +
                        ' only as far as comfortable.'}
                </Text>
                {!!d.end && <Hold ended={ended} cancel={() => update({ ...d, end: 0 })} />}
                {ended ? (
                  <Button
                    primary
                    label="Centred · continue"
                    act={() => update(advance(d, Date.now()))}
                  />
                ) : d.end ? (
                  <>
                    <Text style={s.big}>{Math.ceil((d.end - now) / 1000)} s</Text>
                    <Button primary label="Release early" act={() => update({ ...d, end: 0 })} />
                  </>
                ) : (
                  <Button
                    primary
                    label="Ready · hold"
                    hint="Ready, hold for 5 seconds"
                    act={() => update({ ...d, end: Date.now() + 5000 })}
                  />
                )}
                <Button label="Skip and relax" act={() => update(advance(d, Date.now(), true))} />
              </>
            )}
            <Text style={s.small}>
              {home ? 'Sit upright on a sturdy chair without wheels. Feet flat. ' : ''}Move gently.
              Stop if you feel pain or dizziness.
            </Text>
            {home ? (
              <>
                <Button primary label="Begin" act={() => reset(0)} />
                <Text style={s.small}>Saved sessions · {d.history.length}</Text>
              </>
            ) : (
              <Button label="End session" act={() => reset(-1)} />
            )}
          </>
        )}
      </Page>
    </TelemetryProvider>
  );
}
