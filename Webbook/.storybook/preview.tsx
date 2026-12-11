import React, { useLayoutEffect, type ReactNode } from 'react';
import { definePreview } from '@storybook/react-vite';
import addonDocs from '@storybook/addon-docs';
import addonA11y from '@storybook/addon-a11y';
import { DesignProvider } from '../ui/design-provider';
import { worldbookStorybookTheme } from './theme';
import '../style.css';
import './preview.css';

function WorldbookPreview({ light, children }: { light: boolean; children: ReactNode }) {
  // Match App's selectors. Applying this to the iframe root also themes portals
  // (dropdowns, tooltips and dialogs) rendered outside the story's own container.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
  }, [light]);
  return <DesignProvider light={light}>{children}</DesignProvider>;
}

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    docs: { theme: worldbookStorybookTheme },
    a11y: { test: 'todo' },
  },
  globalTypes: {
    worldbookTheme: {
      description: 'Тема интерфейса Worldbook',
      toolbar: {
        title: 'Тема Worldbook',
        icon: 'circlehollow',
        items: [
          { value: 'dark', title: 'Тёмная' },
          { value: 'light', title: 'Светлая' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { worldbookTheme: 'dark' },
  decorators: [
    (Story, context) => (
      <WorldbookPreview light={context.globals.worldbookTheme === 'light'}>
        <Story />
      </WorldbookPreview>
    ),
  ],
});
