import React from 'react';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import preview from '../.storybook/preview';
import { ProjectNavigation } from '../ui/project-navigation';
import { catalogSpecs, type RecordKind } from '../ui/catalog-model';

const meta = preview.meta({
  title: 'Worldbook/ProjectNavigation',
  component: ProjectNavigation,
  tags: ['autodocs'],
  args: {
    active: null,
    activeKind: 'characters',
    counts: { characters: 2, locations: 1, languages: 3 },
    collapsed: false,
    onSelect: fn(),
    onToggle: fn(),
    onCreate: fn(),
  },
  render: (args) => {
    const [, updateArgs] = useArgs<typeof args>();
    return <div className="wb-story-navigation wb-story-wide">
      <ProjectNavigation {...args}
        recordTree={<div className="nav-record-tree">{args.activeKind === 'locations' ? <button className="person">Северный порт</button> : <><button className="person">Альфа</button><button className="person">Бета</button></>}</div>}
        otherTrees={{ locations: <div className="nav-record-tree"><button className="person">Северный порт</button></div> }}
        onSelect={tool => {
          args.onSelect(tool);
          const kind = tool === null ? 'characters' : tool in catalogSpecs ? tool as RecordKind : undefined;
          updateArgs({ active: tool, activeKind: kind });
        }}
        onToggle={() => { args.onToggle?.(); updateArgs({ collapsed: !args.collapsed }); }}
      />
      <div className="wb-story-surface"><output aria-label="Открытый раздел">{args.active || 'characters'}</output></div>
    </div>;
  },
});

export const Expanded = meta.story({ name: 'Проводник проекта' });
export const Compact = meta.story({ name: 'Свёрнутый проводник', args: { collapsed: true } });
