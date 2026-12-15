# Credits

## Art and audio

All visuals (backgrounds, items, basket, icons, particles, UI) and all sound are **generated in code**
at runtime. The project contains no third-party images, sounds or fonts. Text uses the player's
system fonts. The placeholder covers in `store-assets/` and any screenshots in `docs/images/` are
rendered from the game itself (`tools/store/assets.mjs`).

If a CC0 asset is ever added, record it here with its source URL and licence. A game made from this kit keeps this file and adds its own entries.

## Libraries

| Library                                                  | Use                                                                        | Licence                                  |
| -------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------- |
| [Phaser 3](https://phaser.io)                            | Game framework (bundled in the build)                                      | MIT, © Richard Davey, Phaser Studio Inc. |
| Vite, Vitest, TypeScript, ESLint, Prettier               | Development tooling only (not shipped)                                     | MIT / Apache-2.0                         |
| [Playwright](https://playwright.dev) (`playwright-core`) | QA and store-asset scripts only (not shipped)                              | Apache-2.0                               |
| [fflate](https://github.com/101arrowz/fflate)            | Zipping the release packages (not shipped)                                 | MIT                                      |
| [Mediabunny](https://mediabunny.dev)                     | Encoding the store preview videos (not shipped)                            | MPL-2.0                                  |
| [CrazyGames HTML5 SDK](https://docs.crazygames.com)      | Loaded from the CrazyGames CDN by the CrazyGames builds only (not bundled) | CrazyGames terms                         |
