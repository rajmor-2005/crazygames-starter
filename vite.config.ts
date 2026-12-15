import { defineConfig } from 'vitest/config';
import { BACKGROUND_COLOR, GAME_TITLE } from './src/config.ts';

/** The CrazyGames HTML5 SDK v3, loaded from their CDN as the docs require (sdk/intro). */
const CRAZYGAMES_SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

interface BuildTarget {
  readonly platform: 'local' | 'crazygames';
  readonly ads: boolean;
  readonly outDir: string;
}

/**
 * Build targets, chosen with `--mode` (see package.json and src/core/platform/build.ts):
 * - default (`npm run dev`, `npm run build`): the public demo, with no SDK;
 * - `basic`: CrazyGames Basic Launch with the SDK (gameplay events, Data module saves,
 *   platform mute) and no ads;
 * - `full`: CrazyGames Full Launch with the SDK and ads.
 */
const BUILD_TARGETS: Record<string, BuildTarget> = {
  basic: { platform: 'crazygames', ads: false, outDir: 'dist-basic' },
  full: { platform: 'crazygames', ads: true, outDir: 'dist-full' },
};
const DEFAULT_TARGET: BuildTarget = { platform: 'local', ads: false, outDir: 'dist' };

export default defineConfig(({ mode }) => {
  const target = BUILD_TARGETS[mode] ?? DEFAULT_TARGET;
  return {
    // Relative asset URLs: required by CrazyGames ("never use absolute paths"), and the same
    // build then also runs from a GitHub Pages sub-path.
    base: './',
    define: {
      __GAME_PLATFORM__: JSON.stringify(target.platform),
      __GAME_ADS__: JSON.stringify(target.ads),
    },
    plugins: [
      {
        name: 'game:html',
        transformIndexHtml: (html: string) => {
          const filled = html
            .replaceAll('%GAME_TITLE%', GAME_TITLE)
            .replaceAll('%BACKGROUND_COLOR%', BACKGROUND_COLOR);
          if (target.platform !== 'crazygames') return filled;
          // "Load the SDK before your game code", in <head> (docs: sdk/intro).
          return filled.replace(
            '<title>',
            `<script src="${CRAZYGAMES_SDK_URL}"></script>\n    <title>`,
          );
        },
      },
    ],
    build: {
      target: 'es2020',
      outDir: target.outDir,
      emptyOutDir: true,
      sourcemap: false,
      // Phaser alone is ~1.2 MB minified; `npm run size` tracks the real budget instead.
      chunkSizeWarningLimit: 1600,
    },
    test: {
      include: ['tests/**/*.test.ts'],
      environment: 'node',
    },
  };
});
