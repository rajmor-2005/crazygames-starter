/**
 * Development-only debug menu (a DOM overlay, never in production builds: it is loaded with a
 * dynamic import behind `import.meta.env.DEV`). Toggle it with the DEV button or the ` key.
 * Add your game's own cheats here: skipping time is how you test offline earnings, daily
 * bonuses and streaks without waiting a day.
 */
import { clock } from '../core/clock';
import type { PlatformService } from '../core/platform/PlatformService';
import type { GameSession } from '../game/session';

const HOUR = 3_600_000;

function button(label: string, onClick: () => void): HTMLButtonElement {
  const el = document.createElement('button');
  el.textContent = label;
  el.tabIndex = -1; // never steal keyboard focus from the game (Space would "click" it)
  el.style.cssText =
    'font:600 13px system-ui,sans-serif;padding:6px 10px;margin:3px;border-radius:6px;' +
    'border:1px solid #2c4a7a;background:#14213d;color:#fffaf0;cursor:pointer';
  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
  });
  el.addEventListener('click', onClick);
  return el;
}

export interface DebugServices {
  /** The parts of the AdService the menu uses. */
  readonly ads: { relaxedPacing: boolean; readonly enabled: boolean };
  readonly platform: PlatformService;
}

export function installDebugMenu(session: GameSession, { ads, platform }: DebugServices): void {
  const toggle = button('DEV', () => {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    render();
  });
  toggle.style.cssText +=
    ';position:fixed;left:6px;bottom:6px;z-index:10;opacity:0.75;background:#5c2b8a';

  const panel = document.createElement('div');
  panel.style.cssText =
    'display:none;position:fixed;left:6px;bottom:44px;z-index:10;max-width:340px;' +
    'background:rgba(11,22,48,0.94);border:2px solid #ffc83d;border-radius:10px;padding:8px;' +
    'color:#fffaf0;font:13px system-ui,sans-serif';
  const status = document.createElement('div');
  status.style.cssText = 'margin:2px 3px 6px';

  const skip = (ms: number) => () => {
    clock.advance(ms);
    render();
  };
  const actions: [string, () => void][] = [
    ['Skip 1 h', skip(HOUR)],
    ['Skip 1 day', skip(24 * HOUR)],
    [
      '+100 coins',
      () => {
        session.debugAddCoins(100);
      },
    ],
    [
      '+10K coins',
      () => {
        session.debugAddCoins(10_000);
      },
    ],
    [
      'Ad pacing: real/relaxed',
      () => {
        ads.relaxedPacing = !ads.relaxedPacing;
      },
    ],
    [
      'Reset save',
      () => {
        if (window.confirm('Delete all progress?')) session.debugReset();
      },
    ],
  ];
  panel.append(
    status,
    ...actions.map(([label, run]) =>
      button(label, () => {
        run();
        render();
      }),
    ),
  );

  function render(): void {
    const offsetH = (clock.offsetMs / HOUR).toFixed(1);
    const adState = ads.enabled
      ? `ads ${platform.adsAvailable ? 'ready' : 'unavailable'}${platform.adBlocked ? ' (blocked)' : ''}, ${ads.relaxedPacing ? 'relaxed' : 'real'} pacing`
      : 'no ads in this build';
    status.textContent = `clock +${offsetH} h · runs ${String(session.data.runs)} · ${platform.id}/${platform.environment} · ${adState}`;
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Backquote') {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      render();
    }
  });
  document.body.append(toggle, panel);
}
