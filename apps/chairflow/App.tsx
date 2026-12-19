import React from 'react';
import { View, Text } from 'react-native';
import { TelemetryProvider } from '@foundry/telemetry';
import { Page, Button, Choice, Archive, Daily, useReminder, styles as s, useLocal } from './src/ui';
import { finish } from './src/device';
import { credit } from './src/time';
import { initial, advance, moves, routes } from './src/core';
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
function Figure({ id }: { id: number }) {
  const shirt = '#316254',
    wood = '#975438',
    skin = '#c47750',
    pants = '#412b35';
  return (
    <View style={{ backgroundColor: '#f7e3c1', borderRadius: 24, alignItems: 'center' }}>
      <View style={{ width: 220, height: 183 }}>
        {shape(40, 9, 140, 140, '#ffce7f', 90)}
        {shape(24, 165, 177, 6, '#d4a570')}
        {shape(65, 56, 9, 110, wood, 3)}
        {shape(114, 116, 9, 50, wood, 3)}
        {shape(65, 111, 62, 9, wood, 4)}
        {shape(79, 43, 17, 21, skin)}
        {shape(74, 21, 33, 34, skin)}
        {shape(69, 16, 35, 19, pants)}
        {shape(68, 21, 16, 27, pants)}
        {shape(98, 35, 4, 4, pants)}
        {shape(74, 55, 32, 54, shirt, 14)}
        {shape(82, 95, 58, 17, pants)}
        {shape(125, 99, 15, 64, pants)}
        {shape(126, 154, 32, 11, shirt)}
        {id === 0 ? (
          <>
            {shape(80, 84, 63, 17, '#6c4650', 9, -25)}
            {shape(130, 78, 15, 60, '#6c4650')}
            {shape(130, 132, 32, 12, shirt)}
          </>
        ) : id === 1 ? (
          <>
            {shape(83, 94, 62, 16, '#6c4650')}
            {shape(141, 89, 16, 62, '#6c4650', 8, -39)}
            {shape(159, 132, 31, 12, shirt, 8, 18)}
          </>
        ) : null}
        {shape(id === 2 ? 73 : 85, 61, 13, 53, skin, 8, id === 2 ? 12 : -12)}
        {shape(78, 57, 19, 24, '#427761', 8)}
        {id !== 2 && (
          <Text
            style={{
              position: 'absolute',
              left: 158,
              top: id === 0 ? 53 : 86,
              fontSize: 30,
              color: wood,
            }}
          >
            {id === 0 ? '↑' : '↕'}
          </Text>
        )}
      </View>
    </View>
  );
}
export default function App() {
  const { data: d, update, error, setError } = useLocal(initial);
  const route = routes[d.route]!,
    id = route[d.index] ?? 0,
    move = moves[id]!,
    home = d.index < 0,
    over = d.index === route.length;
  const reset = (index: number, save = false) =>
    update({
      ...d,
      index,
      done: 0,
      count: 0,
      history: save ? credit(d.history, Date.now()) : d.history,
    });
  const next = (skip = false) => {
    finish();
    update(advance(d, skip));
  };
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
            <Text style={s.text}>Completed · {d.done} repetitions</Text>
            <Button
              primary
              label={d.done ? 'Save session' : 'Return home'}
              act={() => reset(-1, !!d.done)}
            />
            <Button label="Restart" act={() => reset(0)} />
          </>
        ) : (
          <>
            <Figure id={home ? route[0]! : id} />
            {home ? (
              <>
                <Text style={s.title}>Move in your chair</Text>
                <View style={s.row}>
                  {['All three', 'Legs', 'Chest'].map((label, route) => (
                    <Button
                      key={label}
                      label={label}
                      act={() => update({ ...d, route })}
                      chosen={route === d.route}
                    />
                  ))}
                </View>
                <Text style={s.tag}>REPETITIONS PER MOVE</Text>
                <Choice
                  values={[1, 3, 5]}
                  value={d.target}
                  select={(target) => update({ ...d, target })}
                />
              </>
            ) : (
              <>
                <Text style={s.tag}>
                  MOVE {d.index + 1} OF {route.length}
                </Text>
                <Text style={s.title}>{move[0]}</Text>
                <Text style={s.text}>{move[1]}</Text>
                <Text style={s.text}>
                  Completed {d.count} of {d.target}
                </Text>
                <View style={s.row}>
                  {Array.from({ length: d.target }, (_, i) => (
                    <View
                      key={i}
                      style={{
                        height: 10,
                        flex: 1,
                        borderRadius: 6,
                        backgroundColor: i < d.count ? '#316254' : '#e9cdae',
                      }}
                    />
                  ))}
                </View>
                <Button
                  primary
                  label={id === 2 ? 'One done' : 'Both sides done'}
                  act={() => next()}
                />
                <Button label="Skip move" act={() => next(true)} />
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
