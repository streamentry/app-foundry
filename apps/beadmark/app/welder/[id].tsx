import { useMemo } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { View } from 'react-native';
import { sortTickets, supersededIds, type Ticket } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, HeaderLink, ScreenFrame, useListStyle } from '../../src/ui/components';
import { TicketCard } from '../../src/ui/ticket-ui';
import { WelderHeader } from '../../src/ui/welder-header';

export default function WelderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, board } = useRecords();
  const listStyle = useListStyle(true);
  const item = board.find((b) => b.welder.id === id);
  const own = useMemo(() => sortTickets(data.tickets.filter((t) => t.welderId === id)), [data.tickets, id]);
  const skip = useMemo(() => supersededIds(data.tickets), [data.tickets]);
  const projects = useMemo(() => new Map(data.projects.map((pr) => [pr.id, pr])), [data.projects]);

  if (!item) {
    return (
      <ScreenFrame>
        <View style={listStyle}>
          <Body>This welder is no longer in your records.</Body>
          <Button kind="quiet" label="Back to the board" onPress={() => router.back()} />
        </View>
      </ScreenFrame>
    );
  }
  const { welder } = item;
  return (
    <ScreenFrame footer={<Button label="Log inspection" onPress={() => router.push({ pathname: '/inspect', params: { welderId: welder.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit" accessibilityLabel={`Edit ${welder.name}`} onPress={() => router.push({ pathname: '/welder-form', params: { id: welder.id } })} />,
      }} />
      <FlashList
        data={own}
        keyExtractor={(t: Ticket) => t.id}
        contentContainerStyle={listStyle}
        ListHeaderComponent={<WelderHeader item={item} tickets={own} />}
        renderItem={({ item: t }) => (
          <TicketCard ticket={t} welder={welder} project={projects.get(t.projectId)} superseded={skip.has(t.id)} showProject
            onPress={() => router.push({ pathname: '/ticket/[id]', params: { id: t.id } })} />
        )}
      />
    </ScreenFrame>
  );
}
