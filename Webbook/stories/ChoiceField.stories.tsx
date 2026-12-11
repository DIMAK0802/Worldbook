import React from 'react';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import preview from '../.storybook/preview';
import { ChoiceField, type Choice } from '../ui/choices';

const sortOptions: Choice[] = [
  { value: 'name', label: 'А—Я' },
  { value: 'reverse', label: 'Я—А' },
  { value: 'original', label: 'По созданию' },
];

const meta = preview.meta({
  title: 'Worldbook/ChoiceField',
  component: ChoiceField,
  tags: ['autodocs'],
  args: { label: 'Сортировка', options: sortOptions, value: 'name', change: fn() },
  render: (args) => {
    const [, updateArgs] = useArgs<typeof args>();
    return <div className="wb-story-stack wb-story-surface">
      <h3>{args.label}</h3>
      <ChoiceField {...args} change={value => { args.change(value); updateArgs({ value }); }} />
      <button type="button">Следующее действие</button>
      <output className="wb-story-result" aria-label="Выбранное значение">{args.value || 'Не выбрано'}</output>
    </div>;
  },
});

export const Sorting = meta.story({ name: 'Сортировка' });

export const LongOptions = meta.story({
  name: 'Длинный и прокручиваемый список',
  args: {
    label: 'Роль персонажа',
    value: 'guardian',
    options: [
      { value: 'guardian', label: 'Хранитель хроник северного архипелага' },
      ...['Исследователь', 'Лекарь', 'Картограф', 'Мастер ремёсел', 'Посол', 'Проводник', 'Архивариус', 'Мореплаватель', 'Вестник', 'Летописец', 'Городской страж'].map((label, index) => ({ value: `role-${index}`, label })),
    ],
  },
});

export const Empty = meta.story({ name: 'Пустой список', args: { options: [], value: '' } });
