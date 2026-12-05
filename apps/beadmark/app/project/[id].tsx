import { useMemo } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { View } from 'react-native';
import { sortTickets, supersededIds, type Ticket } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, HeaderLink, ScreenFrame, useListStyle } from '../../src/ui/components';
import { ProjectHeader } from '../../src/ui/project-header';
import { TicketCard } from '../../src/ui/ticket-ui';

export default function ProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useRecords();
  const listStyle = useListStyle(true);
  const project = data.projects.find((pr) => pr.id === id);
  const own = useMemo(() => sortTickets(data.tickets.filter((t) => t.projectId === id)), [data.tickets, id]);
  const skip = useMemo(() => supersededIds(data.tickets), [data.tickets]);
  const welders = useMemo(() => new Map(data.welders.map((w) => [w.id, w])), [data.welders]);

  if (!project) {
    return (
      <ScreenFrame>
        <View style={listStyle}>
          <Body>This project is no longer in your records.</Body>
          <Button kind="quiet" label="Back to projects" onPress={() => router.back()} />
        </View>
      </ScreenFrame>
    );
  }
  return (
    <ScreenFrame footer={<Button label="Log inspection" onPress={() => router.push({ pathname: '/inspect', params: { projectId: project.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit" accessibilityLabel={`Edit ${project.name}`} onPress={() => router.push({ pathname: '/project-form', params: { id: project.id } })} />,
      }} />
      <FlashList
        data={own}
        keyExtractor={(t: Ticket) => t.id}
        contentContainerStyle={listStyle}
        ListHeaderComponent={<ProjectHeader project={project} tickets={own} />}
        renderItem={({ item: t }) => (
          <TicketCard ticket={t} welder={welders.get(t.welderId)} project={project} superseded={skip.has(t.id)} showProject={false}
            onPress={() => router.push({ pathname: '/ticket/[id]', params: { id: t.id } })} />
        )}
      />
    </ScreenFrame>
  );
}
