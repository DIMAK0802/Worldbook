import { create } from 'storybook/theming';

// Manager and documentation use the neutral Worldbook dark palette. The actual
// stories use the application CSS variables and DesignProvider, not this copy.
export const worldbookStorybookTheme = create({
  base: 'dark',
  brandTitle: 'Worldbook — UI',
  colorPrimary: '#a46d48',
  colorSecondary: '#e0ad83',
  appBg: '#17191e',
  appContentBg: '#1c1f25',
  appPreviewBg: '#17191e',
  appBorderColor: '#343944',
  appBorderRadius: 8,
  textColor: '#ece9e4',
  textMutedColor: '#a7acb6',
  barTextColor: '#a7acb6',
  barSelectedColor: '#e0ad83',
  barBg: '#1c1f25',
  inputBg: '#191c22',
  inputBorder: '#343944',
  inputTextColor: '#ece9e4',
  inputBorderRadius: 8,
  fontBase: '"Segoe UI", system-ui, sans-serif',
  fontCode: '"Cascadia Mono", Consolas, monospace',
});
