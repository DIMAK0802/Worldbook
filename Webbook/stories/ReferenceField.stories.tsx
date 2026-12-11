import React from 'react';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import preview from '../.storybook/preview';
import { ReferenceField, type ProjectReference } from '../ui/project-references';

const entries: ProjectReference[] = [
  { id: 'qa-harbor', name: 'Северный порт', kind: 'locations', label: 'Локация', open: fn() },
  { id: 'qa-valley', name: 'Долина ветров', kind: 'locations', label: 'Локация', open: fn() },
];

const meta = preview.meta({
  title: 'Worldbook/ReferenceField',
  component: ReferenceField,
  tags: ['autodocs'],
  args: { name: 'Место рождения', id: 'qa-birthplace', value: '', target: '', entries, presets: ['Неизвестно'], change: fn() },
  render: (args) => {
    const [, updateArgs] = useArgs<typeof args>();
    return <div className="wb-story-stack wb-story-surface">
      <label htmlFor={args.id}>{args.name}</label>
      <ReferenceField {...args} change={(value, target = '') => { args.change(value, target); updateArgs({ value, target }); }} />
      <output className="wb-story-result" aria-label="Связанная запись">{args.target || 'Свободный текст'}</output>
    </div>;
  },
});

export const Suggestions = meta.story({ name: 'Связь с записью проекта' });
export const Linked = meta.story({ name: 'Сохранённая ссылка', args: { value: 'Северный порт', target: 'qa-harbor' } });
