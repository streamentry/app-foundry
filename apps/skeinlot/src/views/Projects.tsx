import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Icon, type IconName } from '@foundry/icons';
import { projectRows, type ProjectRow, type Verdict } from '../domain/shelf.ts';
import { useKept } from '../state/keep.ts';
import { DO, PROJECT, STATUS, VERDICT } from '../strings.ts';
import { Band } from '../ui/Band.tsx';
import { Blank } from '../ui/Blank.tsx';
import { useInk } from '../ui/look.ts';
import { Foot } from '../ui/Page.tsx';
import { MainButton } from '../ui/press.tsx';
import { Dab } from '../ui/Skeins.tsx';
import { Words, type Tone } from '../ui/Words.tsx';

const LOOK: Readonly<Record<Verdict, { icon: IconName; tone: Tone }>> = {
  empty: { icon: 'todo', tone: 'soft' },
  covered: { icon: 'done', tone: 'yes' },
  ready: { icon: 'pin', tone: 'yes' },
  short: { icon: 'cart', tone: 'short' },
  closed: { icon: 'archive', tone: 'soft' },
};
const DABS = 4;
const newProject = (): void => router.push('/project-edit');

function ProjectBand({ row: { project, needs, verdict } }: { row: ProjectRow }) {
  const ink = useInk();
  const { icon, tone } = LOOK[verdict];
  const word = verdict === 'closed' ? STATUS[project.status] : VERDICT[verdict];
  const yarns = needs.map((n) => n.yarn.name).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[project.name, STATUS[project.status], word, yarns]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push({ pathname: '/project', params: { id: project.id } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      <Band gap={8}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Words set="name" style={{ flex: 1 }}>
            {project.name}
          </Words>
          {verdict === 'closed' ? null : (
            <Words set="small" tone="soft">
              {STATUS[project.status]}
            </Words>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={icon} size={20} color={ink[tone]} />
          <Words set="action" tone={tone} style={{ flexShrink: 1 }}>
            {word}
          </Words>
        </View>
        {needs.length > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {needs.slice(0, DABS).map((n) => (
                <Dab key={n.need.id} shade={n.yarn.shade} size={20} />
              ))}
            </View>
            <Words set="small" tone="soft" numberOfLines={2} style={{ flex: 1 }}>
              {yarns}
            </Words>
          </View>
        ) : null}
      </Band>
    </Pressable>
  );
}

const Space = () => <View style={{ height: 14 }} />;

export function Projects() {
  const { stash } = useKept();
  const rows = useMemo(() => projectRows(stash), [stash]);
  if (rows.length === 0)
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Blank words={PROJECT.empty}>
          <MainButton label={DO.newProject} icon="add" onPress={newProject} />
        </Blank>
      </ScrollView>
    );
  return (
    <>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.project.id}
        renderItem={({ item }) => <ProjectBand row={item} />}
        ItemSeparatorComponent={Space}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
      />
      <Foot>
        <MainButton label={DO.newProject} icon="add" onPress={newProject} />
      </Foot>
    </>
  );
}
