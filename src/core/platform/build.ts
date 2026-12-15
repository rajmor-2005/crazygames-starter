import { GAME_ID } from '../../config';
import { localStoreOrMemory } from '../save/LocalSave';
import { saveKeys } from '../save/SaveService';
import { findCrazyGamesSdk } from './crazyGamesSdk';
import { CrazyGamesPlatform } from './CrazyGamesPlatform';
import { LocalPlatform } from './LocalPlatform';
import type { PlatformService } from './PlatformService';

/*
 * Build target, fixed at build time by `define` in vite.config.ts (see `BUILD_TARGETS` there):
 *
 *   npm run build         →  local       no SDK, no ads   (public demo, GitHub Pages)
 *   npm run build:basic   →  crazygames  SDK, no ads      (CrazyGames Basic Launch)
 *   npm run build:full    →  crazygames  SDK + ads        (CrazyGames Full Launch)
 *
 * Because these are literal constants, the bundler drops the unused platform entirely.
 */
declare const __GAME_PLATFORM__: string;
declare const __GAME_ADS__: boolean;

/** True only in the Full Launch build. */
export const ADS_ENABLED: boolean = __GAME_ADS__;

export function createPlatform(): PlatformService {
  if (__GAME_PLATFORM__ === 'crazygames') {
    const keys = saveKeys(GAME_ID);
    return new CrazyGamesPlatform({
      adsEnabled: __GAME_ADS__,
      findSdk: findCrazyGamesSdk,
      localStore: localStoreOrMemory,
      migrateKeys: [keys.main, keys.backup],
    });
  }
  return new LocalPlatform();
}
