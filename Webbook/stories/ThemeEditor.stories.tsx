import React, { useState, type ComponentProps } from 'react';
import { fn } from 'storybook/test';
import preview from '../.storybook/preview';
import { ThemeEditor } from '../ui/theme-editor';
import { defaultTheme } from '../ui/project-theme';

function ThemeExample(args: ComponentProps<typeof ThemeEditor>) {
  const [open, setOpen] = useState(true);
  const [theme, setTheme] = useState(args.initial);
  return <div className="wb-story-stack wb-story-surface">
    <button type="button" onClick={() => setOpen(true)}>Открыть оформление</button>
    <output aria-label="Применённая тема">{theme.name}</output>
    {open && <ThemeEditor {...args} initial={theme}
      close={() => { args.close(); setOpen(false); }}
      apply={(appearance, name) => { args.apply(appearance, name); setTheme(appearance); setOpen(false); }}
    />}
  </div>;
}

const meta = preview.meta({
  title: 'Worldbook/ThemeEditor',
  component: ThemeEditor,
  tags: ['autodocs'],
  args: { initial: defaultTheme, close: fn(), apply: fn() },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, iframeHeight: 680 } } },
  render: (args, context) => <ThemeExample {...args} light={context.globals.worldbookTheme === 'light'} />,
});

export const ProjectAppearance = meta.story({ name: 'Оформление проекта' });
