import React from 'react';
import { View, Text } from 'react-native';
import { TelemetryProvider } from '@foundry/telemetry';
import {
  Page,
  Button,
  Choice,
  Archive,
  AlertControl,
  styles as s,
  useClock,
  useLocal,
  useReminder,
} from './src/ui';
import { initial, move, minutes } from './src/core';
import { clock } from './src/time';
function Desk({ high }: { high: boolean }) {
  const y = high ? 84 : 45;
  function bar(
    x: number,
    bottom: number,
    width: number,
    height: number,
    backgroundColor = '#ffffff',
  ) {
    return (
      <View
        style={{
          position: 'absolute',
          left: x,
          bottom,
          width,
          height,
          backgroundColor,
          borderRadius: 3,
        }}
      />
    );
  }
  return (
    <View style={{ backgroundColor: '#244DC0', borderRadius: 16, alignItems: 'center' }}>
      <View style={{ height: 178, width: 242 }}>
        {Array.from({ length: 13 }, (_, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: 8,
              bottom: 17 + i * 11,
              width: i % 3 ? 7 : 15,
              height: 2,
              backgroundColor: '#99bbff',
            }}
          />
        ))}
        {bar(32, 14, 205, 2, '#99bbff')}
        {bar(48, 16, 11, y)}
        {bar(199, 16, 11, y)}
        {bar(38, y + 12, 184, 8)}
        {bar(122, y + 20, 14, 15)}
        {bar(84, y + 33, 90, 49, '#132455')}
        {bar(89, y + 38, 80, 39, '#a7caff')}
        {bar(183, y + 20, 17, 21, '#ffd760')}
        {bar(200, y + 26, 6, 10, '#ffd760')}
      </View>
    </View>
  );
}
export default function App() {
  const { data: d, update, error, setError } = useLocal(initial),
    now = useClock();
  const active = !!d.start,
    paused = !!d.left,
    next = d.pose === 'Sit' ? 'Stand' : 'Sit',
    due = active && now >= d.end;
  const go = (action: Parameters<typeof move>[2]) => () => update(move(d, Date.now(), action));
  useReminder(
    active && d.on,
    d.end,
    next + ' when ready. Confirm your switch in StandFlow.',
    setError,
  );
  return (
    <TelemetryProvider>
      <Page
        screen={active ? d.pose : 'off'}
        show
        error={error}
        settings={
          <>
            {(['Sit', 'Stand'] as const).map((p) => (
              <View key={p} style={{ gap: 8 }}>
                <Text style={s.title}>{p} interval</Text>
                <Choice
                  values={p === 'Sit' ? [15, 25, 30, 45, 60] : [5, 10, 15, 20, 30]}
                  value={d[p]}
                  select={(n) => update({ ...d, [p]: n })}
                  suffix="m"
                />
              </View>
            ))}
            <Text style={s.small}>
              Applies to new intervals. Pick a comfortable rhythm. Tracked time stops at the
              scheduled end.
            </Text>
            <AlertControl on={d.on} change={(on) => update({ ...d, on })} />
            <Archive data={d} reset={() => update({ ...d, history: [] })} />
          </>
        }
      >
        <Desk high={(active || paused) && d.pose === 'Stand'} />
        <Text style={s.tag}>
          SIT {d.Sit} MIN / STAND {d.Stand} MIN
        </Text>
        <Text style={s.title}>
          {paused
            ? 'On pause'
            : due
              ? 'Ready to switch?'
              : active
                ? d.pose === 'Sit'
                  ? 'Sitting'
                  : 'Standing'
                : 'At your desk?'}
        </Text>
        {active || paused ? (
          <>
            <Text style={s.big}>{clock(d.left || d.end - now)}</Text>
            <Button
              primary
              label={
                paused
                  ? d.pose === 'Sit'
                    ? 'Resume sitting'
                    : 'Resume standing'
                  : 'Switch to ' + next
              }
              act={go(paused ? 'Resume' : next)}
            />
            <View style={s.row}>
              {active && !due && <Button label="Pause for meeting" act={go('Pause')} />}
              <Button label="Finish" act={go('End')} />
            </View>
          </>
        ) : (
          <>
            <Text style={s.text}>
              Choose your position. Tap to switch only when you actually move.
            </Text>
            <View style={s.row}>
              <Button primary label="Sitting" act={go('Sit')} />
              <Button primary label="Standing" act={go('Stand')} />
            </View>
          </>
        )}
        <View style={s.block}>
          <Text style={s.tag}>TODAY / TIMED MINUTES</Text>
          <View style={s.row}>
            {(['Sit', 'Stand'] as const).map((p) => (
              <View key={p} style={{ flex: 1 }}>
                <Text style={s.small}>{p}</Text>
                <Text style={s.title}>{minutes(d, now, p)}</Text>
              </View>
            ))}
          </View>
        </View>
      </Page>
    </TelemetryProvider>
  );
}
