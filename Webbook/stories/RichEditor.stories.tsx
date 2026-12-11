import React, { useState, type ComponentProps } from 'react';
import { fn } from 'storybook/test';
import preview from '../.storybook/preview';
import { RichEditor } from '../ui/rich-editor';

const markdown = '## История мира\n\n**Хранитель хроник** прибыл в Северный порт.\n\n- Встреча с проводником\n- Путешествие по архипелагу\n\n> Запись из путевого дневника.';

function EditorExample(args: ComponentProps<typeof RichEditor>) {
  const [value, setValue] = useState(args.initial);
  return <div className="wb-story-wide wb-story-surface">
    <RichEditor {...args} onChange={next => { setValue(next); args.onChange(next); }} />
    <output className="wb-story-result" aria-label="Markdown документа">{value}</output>
  </div>;
}

const meta = preview.meta({
  title: 'Worldbook/RichEditor',
  component: RichEditor,
  tags: ['autodocs'],
  args: { initial: markdown, label: 'Описание', onChange: fn(), readOnly: false },
  render: args => <EditorExample key={`${args.initial}:${args.readOnly}`} {...args} />,
});

export const Editable = meta.story({ name: 'Редактирование Markdown' });
export const ReadOnly = meta.story({ name: 'Режим чтения', args: { readOnly: true } });
