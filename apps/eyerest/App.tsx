import React, { useEffect } from 'react';
import { View, Text, StatusBar } from 'react-native';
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
import { finish, useKeepAwake } from './src/device';
import { initial, run } from './src/core';
import { clock, today } from './src/time';
function Horizon() {
  return (
    <View
      accessible={false}
      style={{ height: 165, borderRadius: 28, backgroundColor: '#215066', overflow: 'hidden' }}
    >
      {Array.from({ length: 28 }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            width: (i % 3) + 1,
            height: (i % 3) + 1,
            borderRadius: 4,
            left: `${(i * 37) % 100}%`,
            top: (i * 41) % 86,
            backgroundColor: '#b6dcdc',
          }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          left: '54%',
          top: 28,
          width: 85,
          height: 85,
          borderRadius: 50,
          backgroundColor: '#d6f7cf',
        }}
      />
      {['#487f88', '#306570', '#164352', '#102e3b'].map((backgroundColor, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            backgroundColor,
            width: '135%',
            height: 220,
            borderRadius: 80,
            left: i % 2 ? '-44%' : '12%',
            top: 87 + i * 16,
            transform: [{ rotate: i % 2 ? '18deg' : '-19deg' }],
          }}
        />
      ))}
    </View>
  );
}
function Rest({ ended }: { ended: boolean }) {
  useKeepAwake();
  useEffect(() => {
    if (ended) finish();
  }, [ended]);
  return null;
}
export default function App() {
  const { data: d, update, error, setError } = useLocal(initial),
    now = useClock();
  const rest = d.phase === 'rest',
    work = d.phase === 'work',
    paused = d.phase === 'paused',
    due = now >= d.end;
  const go = (a: string) => () => update(run(d, Date.now(), a));
  useReminder(
    d.on && (work || rest),
    d.end,
    rest ? 'Rest complete. Return when ready.' : 'Time to look into the distance.',
    setError,
  );
  return (
    <TelemetryProvider>
      <>
        <StatusBar barStyle="light-content" />
        <Page
          screen={d.phase}
          show={!rest}
          error={error}
          settings={
            <>
              <Text style={s.title}>Screen interval</Text>
              <Choice
                values={[15, 20, 30, 45]}
                value={d.interval}
                select={(interval) => update({ ...d, interval })}
                suffix=" min"
              />
              <Text style={s.small}>
                Changes take effect next round. The clock measures time only. No camera or gaze
                tracking.
              </Text>
              <AlertControl on={d.on} change={(on) => update({ ...d, on })} />
              <Archive data={d} reset={() => update({ ...d, history: [] })} />
            </>
          }
        >
          {rest ? <Rest ended={due} /> : <Horizon />}
          <Text style={s.tag}>
            {rest
              ? 'REST   /   20 SECONDS'
              : paused
                ? 'PAUSED'
                : work
                  ? 'FOCUS   /   SCREEN TIME'
                  : '20 FEET   /   20 SECONDS'}
          </Text>
          <Text accessibilityLiveRegion="polite" style={s.title}>
            {rest
              ? due
                ? 'Welcome back'
                : 'Look far away'
              : work && due
                ? 'Time for a break'
                : paused
                  ? 'Take your time'
                  : work
                    ? 'Next eye break'
                    : 'Rest your eyes'}
          </Text>
          {rest && !due ? (
            <View style={{ height: 100, justifyContent: 'center' }}>
              <View
                style={{
                  backgroundColor: '#61908e',
                  height: 4,
                  width: `${Math.min(100, (d.end - now) / 200)}%`,
                }}
              />
            </View>
          ) : (
            !rest && (
              <Text style={s.big}>
                {clock(paused ? d.left : work ? d.end - now : d.interval * 60000)}
              </Text>
            )
          )}
          <Text style={s.text}>
            {rest && due
              ? 'Did you take the break?'
              : 'Look at something about 20 feet (6 m) away for 20 seconds. Let your eyes leave the screen.'}
          </Text>
          {rest ? (
            <>
              {due && (
                <Button
                  primary
                  label="Done · restart"
                  hint="Done, restart the focus clock"
                  act={go('done')}
                />
              )}
              <Button label="End without saving" act={go('stop')} />
            </>
          ) : (
            <>
              <Button
                primary
                label={paused ? 'Resume' : work ? 'Rest now' : 'Start focus'}
                act={go(paused ? 'resume' : work ? 'rest' : 'start')}
              />
              <View style={s.row}>
                {!work ? (
                  <Button label="Rest now" act={go('rest')} />
                ) : (
                  <Button
                    label={due ? 'In 2 minutes' : 'Pause'}
                    act={go(due ? 'delay' : 'pause')}
                  />
                )}
                {(work || paused) && <Button label="Stop" act={go('stop')} />}
              </View>
            </>
          )}
          <Text style={s.small}>
            Breaks today · {d.history.filter((t) => today(t, now)).length}
          </Text>
        </Page>
      </>
    </TelemetryProvider>
  );
}
