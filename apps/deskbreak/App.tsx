import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  useColorScheme,
  useWindowDimensions,
  AppState,
  BackHandler,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  Linking,
  Share,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  type Settings,
  defaults,
  dayKey,
  schedule,
  untilTomorrow,
  routine,
  weekly,
  moves,
  areas,
  type Session,
  left,
  pause,
  stage,
} from './src/core.ts';
import { Room } from './src/Room';
import { Icon, type IconName } from '@foundry/icons';
import { StatusBar } from 'expo-status-bar';
import { read, write, webPreview, sync, permit, tap, useKeepAwake } from './src/device';

type Palette = {
  ink: string;
  paper: string;
  sage: string;
  muted: string;
  panel: string;
  card: string;
  border: string;
  accent: string;
  bar: string;
};
const light: Palette = {
  ink: '#133F34',
  paper: '#F9F8F0',
  sage: '#DFECDD',
  muted: '#495F56',
  panel: '#F0F1E7',
  card: '#FFFDF7',
  border: '#D7DDD0',
  accent: '#CF5733',
  bar: '#6A9479',
};
const dark: Palette = {
  ink: '#E4EFE7',
  paper: '#0F1A17',
  sage: '#24362F',
  muted: '#AFC2B8',
  panel: '#18261F',
  card: '#1C2B25',
  border: '#3A5046',
  accent: '#F08A64',
  bar: '#82B492',
};
const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia,serif' });
const clock = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
const when = (t: number) =>
  dayKey(new Date()) === dayKey(new Date(t))
    ? clock(t)
    : new Date(t).toLocaleDateString([], { weekday: 'short' }) + ' ' + clock(t);
const makeStyles = (c: Palette) =>
  StyleSheet.create({
    title: { fontSize: 37, fontFamily: serif, color: c.ink, letterSpacing: -1.1 },
    body: { color: c.muted, fontSize: 17, lineHeight: 25 },
    strong: { color: c.ink, fontWeight: '600', fontSize: 17 },
    micro: { fontWeight: '700', fontSize: 12, color: c.muted, letterSpacing: 1.5 },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    panel: { backgroundColor: c.panel, borderRadius: 23, padding: 16, gap: 12 },
    shell: {
      width: '100%',
      maxWidth: 540,
      alignSelf: 'center',
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 44,
      gap: 15,
    },
  });
const lightTheme = { c: light, styles: makeStyles(light) };
const darkTheme = { c: dark, styles: makeStyles(dark) };
const ThemeContext = createContext(lightTheme);
const useTheme = () => useContext(ThemeContext);
function Button({
  label,
  act,
  active = false,
  main = false,
  wide = false,
  hint,
  icon,
  iconOnly = false,
}: {
  label: string;
  icon?: IconName;
  iconOnly?: boolean;
  act: () => void;
  active?: boolean;
  main?: boolean;
  wide?: boolean;
  hint?: string;
}) {
  const { c } = useTheme();
  const filled = active || main;
  const color = filled ? c.paper : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint || label}
      accessibilityState={{ selected: active }}
      onPress={act}
      style={({ pressed }) => ({
        minHeight: main ? 60 : 48,
        minWidth: 48,
        paddingHorizontal: 13,
        paddingVertical: 10,
        borderRadius: main ? 22 : 16,
        flexGrow: wide ? 1 : 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: filled ? c.ink : c.card,
        borderWidth: 1,
        borderColor: filled ? c.ink : c.border,
        opacity: pressed ? 0.7 : 1,
        flexDirection: 'row',
        gap: 8,
      })}
    >
      {icon && <Icon name={icon} size={main ? 22 : 19} color={color} weight="semibold" />}
      {!iconOnly && (
        <Text
          style={{
            fontSize: main ? 19 : 16,
            fontWeight: '600',
            color,
            textAlign: 'center',
            flexShrink: 1,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
function Week({ history, now }: { history: number[]; now: number }) {
  const { c, styles } = useTheme();
  const days = weekly(now, history),
    max = Math.max(3, ...days.map((d) => d.count));
  return (
    <View style={styles.panel}>
      <Text style={styles.micro}>LAST SEVEN DAYS</Text>
      <View style={styles.row}>
        {days.map((d, i) => (
          <View
            key={i}
            accessible
            accessibilityLabel={d.day + ', ' + d.count + ' breaks'}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            <Text style={styles.strong}>{d.count}</Text>
            <View style={{ height: 42, justifyContent: 'flex-end' }}>
              <View
                style={{
                  width: 20,
                  height: 4 + (38 * d.count) / max,
                  backgroundColor: i === 6 ? c.accent : c.bar,
                  borderRadius: 6,
                }}
              />
            </View>
            <Text style={{ color: c.ink }}>{d.day}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
type Data = { settings: Settings; history: number[]; area: number; duration: number };
const initial: Data = { settings: defaults, history: [], area: 0, duration: 60 };
function load(): Data | null {
  try {
    const raw = read();
    if (!raw) return initial;
    const obj = JSON.parse(raw);
    if (
      !Array.isArray(obj.history) ||
      !Array.isArray(obj.settings?.days) ||
      !areas[obj.area] ||
      ![30, 60, 180].includes(obj.duration)
    )
      return null;
    return obj;
  } catch {
    return null;
  }
}
function Awake() {
  useKeepAwake();
  return null;
}
export default function App() {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  return (
    <ThemeContext.Provider value={theme}>
      <SafeAreaProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.c.paper }}>
          <Desk />
        </SafeAreaView>
      </SafeAreaProvider>
    </ThemeContext.Provider>
  );
}
function Desk() {
  const { c, styles } = useTheme();
  const compact = useWindowDimensions().height < 680;
  const [stored] = useState(load);
  const [data, setData] = useState(stored ?? initial);
  const [screen, setScreen] = useState<'home' | 'session' | 'done' | 'settings' | 'guide'>('home');
  const [session, setSession] = useState<Session | null>(null);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(data.settings);
  const [busy, setBusy] = useState(false);
  const [due, setDue] = useState(false);
  const [reset, setReset] = useState(false);
  const [ready, setReady] = useState(false);
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ended = useRef(false),
    lastStep = useRef(0),
    revision = useRef(0);
  const p = data.settings;
  const ms = session ? left(session, now) : 0;
  const step = session ? stage(session, ms) : 0;
  // Android Back returns to home from any inner screen; during a break it ends the break like "End early".
  useEffect(() => {
    if (screen === 'home') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'session') setSession(null);
      setScreen('home');
      return true;
    });
    return () => sub.remove();
  }, [screen]);
  const index = session?.steps[step] ?? 0;
  const move = moves[index]!;
  const next = schedule(p, now)[0];
  const today = data.history.filter((t) => dayKey(new Date(t)) === dayKey(new Date(now))).length;
  function persist(d: Data) {
    setData(d);
    if (!stored) return;
    try {
      write(JSON.stringify(d));
    } catch {
      setError('Changes are temporary. Device storage is unavailable.');
    }
  }
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
    setReset(false);
  }, [screen]);
  useEffect(() => {
    const onDue = () => setDue(true);
    if (webPreview) window.addEventListener('deskbreak', onDue);
    const sub = AppState.addEventListener('change', (state) => {
      const t = Date.now();
      if (state !== 'active') setSession((prev) => (prev ? pause(prev, t) : null));
      else {
        setNow(t);
        setReady(true);
        revision.current++;
        setData((d) => ({ ...d, settings: { ...d.settings } }));
      }
    });
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => {
      sub.remove();
      clearInterval(timer);
      if (webPreview) window.removeEventListener('deskbreak', onDue);
    };
  }, []);
  useEffect(() => {
    if (!stored) return;
    const rev = ++revision.current;
    if (!ready && !p.enabled) return;
    setBusy(true);
    setError('');
    sync(p)
      .catch((e) => {
        if (rev === revision.current) setError(e.message || 'Check notification settings.');
      })
      .finally(() => {
        if (rev === revision.current) setBusy(false);
      });
  }, [p, ready, stored]);
  useEffect(() => {
    if (!session || session.anchor === null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [session]);
  useEffect(() => {
    if (!session || ended.current) return;
    if (step !== lastStep.current) {
      lastStep.current = step;
      if (p.taps) tap();
    }
    if (ms > 0) return;
    ended.current = true;
    const t = Date.now();
    if (p.taps) tap();
    persist({
      ...data,
      history: [...data.history, t].slice(-500),
      settings: { ...p, lastBreak: t },
    });
    setSession(null);
    setScreen('done');
  }, [session, ms, step, p, data]);
  function begin() {
    const t = Date.now();
    ended.current = false;
    lastStep.current = 0;
    setDue(false);
    setNow(t);
    setSession({
      steps: routine(data.area, data.duration, data.history.length),
      remaining: data.duration * 1000,
      anchor: t,
    });
    setScreen('session');
  }
  function change(settings: Settings) {
    setReady(true);
    persist({ ...data, settings });
    setNow(Date.now());
    setDue(false);
    setScreen('home');
  }
  async function apply() {
    if (busy) return;
    if (draft.enabled && !webPreview) {
      setBusy(true);
      try {
        if (!(await permit())) {
          setError(
            'Reminders are blocked. Allow notifications in system settings or save with reminders off.',
          );
          return;
        }
      } catch {
        setError('Check system notification settings and try again.');
        return;
      } finally {
        setBusy(false);
      }
    }
    change(draft);
  }
  function settings() {
    setDraft(p);
    setScreen('settings');
  }
  const buttons = (
    options: number[],
    selected: number,
    fn: (n: number) => void,
    label: (n: number) => string,
  ) => (
    <View style={styles.row}>
      {options.map((n) => (
        <Button key={n} label={label(n)} wide active={n === selected} act={() => fn(n)} />
      ))}
    </View>
  );
  const quiet = p.quietUntil > now;
  const nextText = busy
    ? 'Updating schedule…'
    : error
      ? 'Schedule unconfirmed'
      : !p.enabled
        ? 'Reminders off'
        : next
          ? 'Next break · ' + when(next)
          : 'No breaks in this window';
  return (
    <ScrollView
      ref={ref}
      contentContainerStyle={[styles.shell, compact && screen === 'session' && { gap: 8 }]}
    >
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View style={styles.row}>
          <View
            style={{
              backgroundColor: '#DE633D',
              height: 22,
              width: 22,
              borderTopLeftRadius: 13,
              borderBottomRightRadius: 13,
            }}
          />
          <Text style={{ fontFamily: serif, fontSize: 24, color: c.ink }}>DeskBreak</Text>
        </View>
        {screen === 'home' ? (
          <Button label="Reminders" icon="bell" act={settings} />
        ) : screen !== 'session' ? (
          <Button
            label={screen === 'settings' ? 'Cancel' : 'Home'}
            icon={screen === 'settings' ? 'close' : 'home'}
            act={() => {
              setScreen('home');
            }}
          />
        ) : null}
      </View>
      {!stored && (
        <Text style={styles.body}>Temporary mode. Saving and reminders are unavailable.</Text>
      )}
      {!!error && (
        <View style={styles.panel}>
          <Text accessibilityRole="alert" style={styles.body}>
            {error}
          </Text>
          {!webPreview && (
            <Button
              label="System settings"
              icon="settings"
              act={() => void Linking.openSettings()}
            />
          )}
        </View>
      )}
      {screen === 'home' && (
        <>
          {due && (
            <Text accessibilityRole="alert" style={styles.strong}>
              Your next break is ready.
            </Text>
          )}
          <View style={{ gap: 6 }}>
            <Text style={styles.micro}>
              {today} {today === 1 ? 'BREAK' : 'BREAKS'} TODAY
            </Text>
            <Text style={styles.title}>Take a breather.</Text>
          </View>
          <Room />
          <View style={styles.row}>
            <Text style={[styles.strong, { flex: 1 }]}>
              {moves[routine(data.area, data.duration, data.history.length)[0]!]![1]}
            </Text>
            <Text style={styles.body}>{data.duration / 30} × 30 sec</Text>
          </View>
          {buttons(
            [30, 60, 180],
            data.duration,
            (d) => persist({ ...data, duration: d }),
            (d) => (d === 30 ? '30 sec' : d === 60 ? '1 min' : '3 min'),
          )}
          <Button
            label="Start break"
            hint="Starts a guided seated break"
            icon="play"
            main
            act={begin}
          />
          <Text style={styles.body}>
            Use a stable, non-rolling chair. Move gently and stop if you feel pain or dizziness.
          </Text>
          <Text style={styles.micro}>START WITH</Text>
          <View style={styles.row}>
            {areas.map((a, i) => (
              <Button
                key={a}
                label={i ? a : 'Rotate'}
                active={data.area === i}
                act={() => persist({ ...data, area: i })}
              />
            ))}
          </View>
          <View style={styles.panel}>
            <Text style={styles.strong}>{nextText}</Text>
            {p.enabled ? (
              <>
                <Text style={styles.body}>
                  {quiet ? 'Quiet until ' + when(p.quietUntil) : 'Meeting coming up?'}
                </Text>
                <View style={styles.row}>
                  {quiet ? (
                    <Button
                      label="Resume schedule"
                      icon="bell"
                      act={() => change({ ...p, quietUntil: 0 })}
                    />
                  ) : (
                    <>
                      {[30, 60].map((m) => (
                        <Button
                          key={m}
                          label={'Pause ' + m + 'm'}
                          icon="pause"
                          act={() => change({ ...p, quietUntil: Date.now() + m * 60000 })}
                        />
                      ))}
                      <Button
                        label="Done for today"
                        icon="moon"
                        act={() => change({ ...p, quietUntil: untilTomorrow(Date.now()) })}
                      />
                    </>
                  )}
                </View>
              </>
            ) : (
              <Button label="Set work hours" icon="clock" act={settings} />
            )}
          </View>
          <Button
            label="Browse guides"
            hint="Shows all six movement guides"
            icon="list"
            act={() => setScreen('guide')}
          />
          <Week history={data.history} now={now} />
          {webPreview && (
            <Text style={styles.body}>
              Browser trial · Reminders appear only while this page is open and visible.
            </Text>
          )}
        </>
      )}
      {screen === 'guide' && (
        <>
          <Text style={styles.title}>Seated guides</Text>
          <Text style={styles.body}>
            Feet supported. Breathe normally and stay within an easy range. Only do movements that
            feel comfortable. Check with your clinician if you have restrictions.
          </Text>
          {moves.map(([area, title, detail], i) => (
            <View key={area} style={styles.panel}>
              <Text style={styles.micro}>{area.toUpperCase()}</Text>
              <Text style={styles.strong}>{title}</Text>
              <Text style={styles.body}>{detail}</Text>
              <Button
                label={'Choose ' + area.toLowerCase()}
                icon="chevronRight"
                act={() => {
                  persist({ ...data, area: i + 1 });
                  setScreen('home');
                }}
              />
            </View>
          ))}
        </>
      )}
      {screen === 'session' && session && (
        <>
          {session.anchor !== null && <Awake />}
          <Text style={styles.micro}>
            STEP {step + 1} OF {session.steps.length} / {move[0].toUpperCase()}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.title, compact && { fontSize: 29 }]}
          >
            {move[1]}
          </Text>
          <Room move={index} paused={session.anchor === null} />
          <Text
            style={[
              styles.body,
              { fontSize: compact ? 17 : 20, lineHeight: compact ? 23 : 29, color: c.ink },
            ]}
          >
            {move[2]}
          </Text>
          <View style={styles.row}>
            <Text style={[styles.title, { fontVariant: ['tabular-nums'] }]}>
              {Math.ceil((ms - (session.steps.length - 1 - step) * 30000) / 1000)}s
            </Text>
            <Text style={styles.body}>
              {session.anchor === null
                ? 'Paused'
                : session.steps[step + 1] !== undefined
                  ? 'Next · ' + moves[session.steps[step + 1]!]![0]
                  : 'Last movement'}
            </Text>
          </View>
          <View style={{ height: 9, backgroundColor: c.sage, borderRadius: 6 }}>
            <View
              style={{
                height: 9,
                borderRadius: 6,
                backgroundColor: c.accent,
                width: `${100 * (1 - ms / (30000 * session.steps.length))}%`,
              }}
            />
          </View>
          <View style={styles.row}>
            <Button
              main
              wide
              label={session.anchor === null ? 'Resume' : 'Pause'}
              icon={session.anchor === null ? 'play' : 'pause'}
              act={() => {
                const t = Date.now();
                setNow(t);
                setSession(session.anchor === null ? { ...session, anchor: t } : pause(session, t));
              }}
            />
            <Button
              label="Swap move"
              icon="swap"
              act={() => {
                const steps = session.steps.slice();
                steps[step] = (index + 1) % moves.length;
                setSession({ ...session, steps });
              }}
            />
          </View>
          <Button
            label="End early"
            icon="stop"
            act={() => {
              setSession(null);
              setScreen('home');
            }}
          />
          <Text style={styles.body}>Stop if uncomfortable. Rest whenever you like.</Text>
        </>
      )}
      {screen === 'done' && (
        <>
          <Text style={styles.title}>Break complete.</Text>
          <Room />
          <Text style={styles.body}>
            {today} {today === 1 ? 'break' : 'breaks'} today. {nextText}.
          </Text>
          <Button
            label="Done"
            hint="Returns to the home screen"
            icon="done"
            main
            act={() => setScreen('home')}
          />
          <Week history={data.history} now={now} />
        </>
      )}
      {screen === 'settings' && (
        <>
          <Text style={styles.title}>Your workday</Text>
          <Text style={styles.body}>
            {webPreview
              ? 'Browser trial. Keep this tab visible for in-page reminders.'
              : 'Quiet local reminders. No calendar access. We ask for notification permission only when you save with reminders on.'}
          </Text>
          <View style={styles.row}>
            {[false, true].map((on) => (
              <Button
                key={String(on)}
                wide
                label={on ? 'Reminders on' : 'Off'}
                active={draft.enabled === on}
                act={() => setDraft({ ...draft, enabled: on })}
              />
            ))}
          </View>
          {draft.enabled && (
            <>
              <Text style={styles.micro}>WORK DAYS</Text>
              <View style={styles.row}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => (
                  <Button
                    key={i}
                    label={label}
                    active={draft.days.includes(i)}
                    act={() =>
                      setDraft({
                        ...draft,
                        days: draft.days.includes(i)
                          ? draft.days.filter((x) => x !== i)
                          : [...draft.days, i],
                      })
                    }
                  />
                ))}
              </View>
              {(['start', 'end'] as const).map((key) => (
                <View style={[styles.row, { justifyContent: 'space-between' }]} key={key}>
                  <Text style={styles.strong}>
                    {key === 'start' ? 'From' : 'Until'} {String(draft[key]).padStart(2, '0')}:00
                  </Text>
                  <View style={styles.row}>
                    {[-1, 1].map((d) => (
                      <Button
                        key={d}
                        label={d === 1 ? 'Later' : 'Earlier'}
                        icon={d === 1 ? 'increment' : 'decrement'}
                        iconOnly
                        hint={
                          (key === 'start' ? 'Start' : 'End') +
                          (d === 1 ? ' one hour later' : ' one hour earlier')
                        }
                        act={() => {
                          const n = draft[key] + d;
                          if (
                            n >= 0 &&
                            n <= 24 &&
                            (key === 'start' ? n < draft.end : n > draft.start)
                          )
                            setDraft({ ...draft, [key]: n });
                        }}
                      />
                    ))}
                  </View>
                </View>
              ))}
              <Text style={styles.micro}>REMIND EVERY · MINUTES</Text>
              {buttons(
                [30, 45, 60, 90, 120],
                draft.interval,
                (n) => setDraft({ ...draft, interval: n }),
                String,
              )}
              <Button
                label={draft.lunch ? 'Lunch muted · 12–13' : 'Mute lunch · 12–13'}
                icon="feed"
                active={draft.lunch}
                act={() => setDraft({ ...draft, lunch: !draft.lunch })}
              />
              <Text style={styles.body}>
                First reminder one interval after starting work. The end hour is quiet. Open weekly
                and after travel to refresh up to 48 upcoming alerts.
              </Text>
              <View style={styles.panel}>
                <Text style={styles.strong}>Coming up</Text>
                <Text style={styles.body}>
                  {schedule(draft, now).slice(0, 3).map(when).join('   ·   ') ||
                    'Select a day and allow a longer work window.'}
                </Text>
              </View>
            </>
          )}
          {!webPreview && (
            <Button
              label={draft.taps ? 'Gentle taps on' : 'Gentle taps off'}
              hint={
                draft.taps
                  ? 'Gentle haptic taps between moves are on'
                  : 'Gentle haptic taps between moves are off'
              }
              icon="haptics"
              active={draft.taps}
              act={() => setDraft({ ...draft, taps: !draft.taps })}
            />
          )}
          {stored && !busy && (!draft.enabled || schedule(draft, now).length > 0) && (
            <Button main label="Save schedule" icon="save" act={() => void apply()} />
          )}
          {busy && <Text style={styles.body}>Updating reminders…</Text>}
          <Text style={styles.micro}>ON THIS DEVICE</Text>
          <Text style={styles.body}>
            Only your settings and the last 500 completion times are saved. No account or analytics.
          </Text>
          <Button
            label="Privacy policy"
            hint="Opens the DeskBreak privacy policy in your browser"
            icon="privacy"
            act={() =>
              void Linking.openURL('https://runlumi.app/apps/deskbreak/privacy/').catch(() =>
                setError('Could not open the privacy policy.'),
              )
            }
          />
          {!webPreview && (
            <Button
              label="Share history"
              hint="Shares completion times as CSV text"
              icon="share"
              act={() =>
                void Share.share({
                  message: [
                    'completed_utc',
                    ...data.history.map((t) => new Date(t).toISOString()),
                  ].join('\n'),
                }).catch(() => setError('Could not share history.'))
              }
            />
          )}
          <Button
            label={reset ? 'Confirm clear' : 'Clear history'}
            icon="delete"
            act={() => {
              if (reset) {
                persist({ ...data, history: [], settings: { ...p, lastBreak: 0 } });
                setDraft({ ...draft, lastBreak: 0 });
              }
              setReset(!reset);
            }}
          />
        </>
      )}
    </ScrollView>
  );
}
