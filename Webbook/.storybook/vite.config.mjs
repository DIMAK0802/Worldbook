import { defineConfig } from 'vite';

// The Storybook builder owns its server, HTML and build output. Static assets are
// served by staticDirs in main.ts, including Worldbook's genuine theme artwork.
export default defineConfig({ publicDir: false });
