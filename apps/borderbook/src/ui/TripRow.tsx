import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { tripLength, type Trip } from '../domain/index.ts';
import { Row } from './components';
import { PlaceBadge } from './PlaceBadge';
import { dateText, placeName, plural } from './format';
import { useBorderTheme } from './theme';

interface Props { readonly trip: Trip; readonly today: string; readonly order: readonly string[]; readonly onPress: () => void }

/** One trip: place name and code, the dates typed, inclusive days, and a Planned or Still there tag with a symbol. */
export const TripRow = memo(function TripRow({ trip, today, order, onPress }: Props) {
  const { p } = useBorderTheme();
  const span = trip.exit === null ? `${dateText(trip.entry)}, still there` : `${dateText(trip.entry)} to ${dateText(trip.exit)}`;
  const days = tripLength(trip, today);
  const tag = trip.planned ? 'Planned' : trip.exit === null ? 'Still there' : null;
  const subtitle = `${span} · ${plural(days, 'day', 'days')}${trip.note ? ` · ${trip.note}` : ''}`;
  return (
    <Row
      leading={<PlaceBadge code={trip.place} order={order} planned={trip.planned} />}
      title={`${placeName(trip.place)} (${trip.place})`}
      subtitle={subtitle}
      accessibilityLabel={`${placeName(trip.place)}, ${span}, ${plural(days, 'day', 'days')}${tag ? `, ${tag}` : ''}${trip.note ? `. ${trip.note}` : ''}`}
      hint="Opens this trip to edit it"
      onPress={onPress}
      trailing={tag ? (
        <View style={styles.tag}>
          <Icon name={trip.planned ? 'calendar' : 'location'} size={16} color={trip.planned ? p.planned : p.accent} />
          <Text style={[styles.tagText, { color: trip.planned ? p.planned : p.accent }]}>{tag}</Text>
        </View>
      ) : null}
    />
  );
});

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tagText: { fontSize: 13, fontWeight: '700' },
});
