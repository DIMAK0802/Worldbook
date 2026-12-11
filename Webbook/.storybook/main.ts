import { defineMain } from '@storybook/react-vite/node';
import { fileURLToPath } from 'node:url';

export default defineMain({
  stories: ['../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {
      // Do not inherit the desktop bundler's fixed app.js output or PDF-copy plugin.
      builder: { viteConfigPath: fileURLToPath(new URL('./vite.config.mjs', import.meta.url)) },
    },
  },
  staticDirs: ['../public'],
  async viteFinal(config) {
    const { mergeConfig } = await import('vite');
    // Worldbook's theme tokens contain relative artwork URLs. Resolve those
    // URLs from the same output level as the desktop CSS, not from /assets/.
    return mergeConfig(config, { build: { assetsDir: '' } });
  },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
});
