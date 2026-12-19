import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTelemetryConsent } from '@foundry/telemetry';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  formatTime,
  parseRecords,
  recordStats,
  type Difficulty,
  type SolveRecord,
} from './domain';
import { dark, digitFont, light, type Ink } from './theme';

const RECORDS_KEY = 'gridwell.records.v1';
const RECENT_LIMIT = 30;

function formatSolvedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

function BackButton({ ink, onPress }: { ink: Ink; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Back to puzzle"
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? ink.peer : 'transparent',
      })}
    >
      <Icon name="chevronLeft" size={24} color={ink.accent} weight="semibold" />
    </Pressable>
  );
}

function PrimaryAction({
  ink,
  icon,
  label,
  onPress,
}: {
  ink: Ink;
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: 20,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: ink.accent,
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Icon name={icon} size={19} color={ink.onAccent} weight="semibold" />
      <Text style={{ color: ink.onAccent, fontSize: 16, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

function DifficultyCard({
  ink,
  difficulty,
  records,
}: {
  ink: Ink;
  difficulty: Difficulty;
  records: readonly SolveRecord[];
}) {
  const stats = recordStats(records, difficulty);
  const label = DIFFICULTY_LABEL[difficulty];
  const best = stats.bestMs === null ? '—' : formatTime(stats.bestMs);
  const meta =
    stats.solved === 0
      ? 'No solves yet'
      : stats.solved +
        (stats.solved === 1 ? ' solve' : ' solves') +
        (stats.averageMs !== null ? ' · avg ' + formatTime(stats.averageMs) : '');
  return (
    <View
      accessible
      accessibilityLabel={`${label}: best ${stats.bestMs === null ? 'none' : formatTime(stats.bestMs)}, ${meta}`}
      style={{
        width: '48.5%',
        backgroundColor: ink.sheet,
        borderWidth: 1,
        borderColor: ink.rule,
        borderRadius: 14,
        padding: 14,
        gap: 3,
        minHeight: 104,
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: ink.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>
          {label.toUpperCase()}
        </Text>
        <Icon name="puzzle" size={16} color={ink.faint} />
      </View>
      <Text style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 28 }}>{best}</Text>
      <Text numberOfLines={1} style={{ color: ink.faint, fontSize: 12 }}>
        {meta}
      </Text>
    </View>
  );
}

export default function StatsScreen() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const router = useRouter();
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width - 32, 560);
  const [records, setRecords] = useState<SolveRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const telemetry = useTelemetryConsent();

  useEffect(() => {
    void Storage.getItem(RECORDS_KEY).then((raw) => {
      setRecords(parseRecords(raw));
      setLoaded(true);
    });
  }, []);

  const recent = records.slice(0, RECENT_LIMIT);
  const latest = records[0];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.paper }}>
      <ScrollView
        contentContainerStyle={{
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingBottom: 32,
          gap: 14,
        }}
      >
        <View
          style={{
            width: pageWidth,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingTop: 4,
          }}
        >
          <BackButton ink={ink} onPress={() => router.back()} />
          <Text
            accessibilityRole="header"
            style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 28 }}
          >
            Solve history
          </Text>
        </View>

        {!loaded ? (
          <Text style={{ color: ink.faint, fontSize: 16, paddingVertical: 40 }}>
            Loading history…
          </Text>
        ) : records.length === 0 ? (
          <View
            style={{
              width: pageWidth,
              backgroundColor: ink.sheet,
              borderWidth: 1,
              borderColor: ink.rule,
              borderRadius: 18,
              padding: 28,
              alignItems: 'center',
              gap: 10,
              marginTop: 8,
            }}
          >
            <View
              style={{
                width: 84,
                height: 84,
                borderRadius: 42,
                backgroundColor: ink.peer,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="puzzle" size={42} color={ink.faint} label="Empty solve history" />
            </View>
            <Text
              style={{
                color: ink.graphite,
                fontFamily: digitFont,
                fontSize: 24,
                textAlign: 'center',
              }}
            >
              No solves yet
            </Text>
            <Text style={{ color: ink.faint, fontSize: 15, textAlign: 'center' }}>
              Finish a puzzle to build your history.
            </Text>
            <View style={{ marginTop: 8 }}>
              <PrimaryAction
                ink={ink}
                icon="play"
                label="Play puzzle"
                onPress={() => router.back()}
              />
            </View>
          </View>
        ) : (
          <>
            <View
              accessible
              accessibilityLabel={`${records.length} solved${latest ? ', latest ' + DIFFICULTY_LABEL[latest.difficulty] + ' in ' + formatTime(latest.elapsedMs) : ''}`}
              style={{
                width: pageWidth,
                backgroundColor: ink.sheet,
                borderWidth: 1,
                borderColor: ink.rule,
                borderRadius: 18,
                padding: 18,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <View style={{ gap: 2 }}>
                <Text
                  style={{ color: ink.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}
                >
                  TOTAL SOLVED
                </Text>
                <Text
                  style={{
                    color: ink.graphite,
                    fontFamily: digitFont,
                    fontSize: 46,
                    lineHeight: 52,
                  }}
                >
                  {records.length}
                </Text>
                {latest ? (
                  <Text numberOfLines={1} style={{ color: ink.faint, fontSize: 14 }}>
                    Latest {DIFFICULTY_LABEL[latest.difficulty]} · {formatTime(latest.elapsedMs)}
                  </Text>
                ) : null}
              </View>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: ink.peer,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="chart" size={30} color={ink.accent} />
              </View>
            </View>

            <View
              style={{
                width: pageWidth,
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                rowGap: 10,
              }}
            >
              {DIFFICULTIES.map((difficulty) => (
                <DifficultyCard
                  key={difficulty}
                  ink={ink}
                  difficulty={difficulty}
                  records={records}
                />
              ))}
            </View>

            <View style={{ width: pageWidth, gap: 8 }}>
              <Text
                style={{
                  color: ink.faint,
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 1,
                  paddingHorizontal: 2,
                }}
              >
                {records.length > RECENT_LIMIT
                  ? 'RECENT SOLVES · LAST ' + RECENT_LIMIT
                  : 'RECENT SOLVES'}
              </Text>
              <View
                style={{
                  backgroundColor: ink.sheet,
                  borderWidth: 1,
                  borderColor: ink.rule,
                  borderRadius: 16,
                  overflow: 'hidden',
                }}
              >
                {recent.map((record, index) => (
                  <View
                    key={record.completedAt + '-' + record.seed + '-' + index}
                    accessible
                    accessibilityLabel={`${DIFFICULTY_LABEL[record.difficulty]} solved in ${formatTime(record.elapsedMs)}, ${record.mistakes} ${record.mistakes === 1 ? 'mistake' : 'mistakes'}${record.hints > 0 ? ', ' + record.hints + (record.hints === 1 ? ' hint' : ' hints') : ''}, ${formatSolvedDate(record.completedAt)}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      borderTopWidth: index === 0 ? 0 : 1,
                      borderTopColor: ink.rule,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: ink.peer,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="puzzle" size={20} color={ink.pencil} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={{ color: ink.graphite, fontSize: 16, fontWeight: '700' }}
                      >
                        {DIFFICULTY_LABEL[record.difficulty]}
                      </Text>
                      <Text numberOfLines={1} style={{ color: ink.faint, fontSize: 13 }}>
                        {formatSolvedDate(record.completedAt) +
                          ' · ' +
                          record.mistakes +
                          (record.mistakes === 1 ? ' mistake' : ' mistakes')}
                        {record.hints > 0
                          ? ' · ' + record.hints + (record.hints === 1 ? ' hint' : ' hints')
                          : ''}
                      </Text>
                    </View>
                    <Text style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 20 }}>
                      {formatTime(record.elapsedMs)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        <View
          style={{
            width: pageWidth,
            backgroundColor: ink.sheet,
            borderWidth: 1,
            borderColor: ink.rule,
            borderRadius: 18,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 4,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 20 }}
          >
            Your data
          </Text>
          <TelemetryConsentToggle
            p={{
              ink: ink.graphite,
              muted: ink.faint,
              accent: ink.pencil,
              border: ink.rule,
              surface: ink.sheet,
            }}
            locale="en"
          />
          {telemetry.available ? (
            <Text style={{ color: ink.faint, fontSize: 13, lineHeight: 19 }}>
              Entries stay on this device. Anonymous usage statistics are on until you turn them
              off.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
