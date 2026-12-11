import React from 'react';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import preview from '../.storybook/preview';
import { PageTabs, closePage, type PageTab } from '../ui/page-tabs';

function tab(key: string, title: string, subtitle: string): PageTab {
  return { key, title, subtitle, kind: 'characters', record: key, version: '', section: 0, readMode: true, special: false, target: '', tool: null };
}
const tabs = [tab('alpha', 'Альфа', 'Персонажи'), tab('beta', 'Бета', 'Персонажи'), tab('harbor', 'Северный порт', 'Локации')];

const meta = preview.meta({
  title: 'Worldbook/PageTabs',
  component: PageTabs,
  tags: ['autodocs'],
  args: { tabs, active: 'alpha', onActivate: fn(), onClose: fn() },
  render: (args) => {
    const [, updateArgs] = useArgs<typeof args>();
    return <div className="wb-story-wide">
      <PageTabs {...args} onActivate={item => { args.onActivate(item); updateArgs({ active: item.key }); }} onClose={key => {
        args.onClose(key);
        const next = closePage(args.tabs, key, args.active);
        updateArgs({ tabs: next.tabs, active: next.activate === undefined ? args.active : next.activate?.key || '' });
      }} />
      <div className="wb-story-surface"><output aria-label="Активная вкладка">{args.tabs.find(item => item.key === args.active)?.title || 'Нет открытых вкладок'}</output></div>
    </div>;
  },
});

export const OpenPages = meta.story({ name: 'Открытие и закрытие вкладок' });
export const Crowded = meta.story({
  name: 'Много вкладок',
  args: { tabs: [...tabs, ...Array.from({ length: 8 }, (_, index) => tab(`page-${index}`, `Досье мира · глава ${index + 1}`, 'Энциклопедия'))], active: 'page-7' },
});
