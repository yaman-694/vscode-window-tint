# Window Tint

Gives every VS Code window a subtle, near-black color tint so you can tell projects apart when several windows are open.

## How it works

- When a window with a folder or workspace opens, it gets a dark tint on the title bar, activity bar and status bar.
- The color comes from the project's path, so the same project always gets the same color, with no setup.
- A thin, brighter line in the same color marks the edges, so windows are easy to tell apart while the tint stays dark.
- Windows without a folder are left alone.

## Commands

- `Window Tint: Apply Tint` - tint this window (and turn auto-tint back on for it).
- `Window Tint: Pick Another Color` - pick a random color for this project, if two projects look too alike.
- `Window Tint: Remove Tint` - remove the tint and stop auto-tinting this project.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `windowTint.automatic` | `true` | Tint windows automatically when they open. |
| `windowTint.saturation` | `30` | How much color the tint has (0 = plain gray). |
| `windowTint.lightness` | `15` | How light the tint is (0 = black). |
| `windowTint.targets` | all three | Which parts get the tint: `titleBar`, `activityBar`, `statusBar`. |
| `windowTint.accentBorder` | `true` | Draw the brighter edge line. |

## Where the color is saved

VS Code only lets an extension color a window through the `workbench.colorCustomizations` setting, so the tint is written to the project's `.vscode/settings.json`.
Only the extension's own keys are added or removed; any other colors you set there are kept.
If a repo tracks `.vscode/settings.json`, the tint shows up as a change in git, so add it to `.git/info/exclude` or run `Window Tint: Remove Tint` in that project.

## Build and install

```sh
npm test
npx @vscode/vsce package --skip-license
code --install-extension window-tint-0.1.0.vsix
```
