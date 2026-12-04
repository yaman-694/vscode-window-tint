# Window Tint

Know which VS Code window is which.
Window Tint gives every project its own glassy color, blended over the theme you already use.

![Window Tint tinting three VS Code windows](images/demo.gif)

## Features

- **Automatic.** Open a folder and the window is tinted. Nothing to set up.
- **Same project, same color.** The color comes from the project's path, so a project always looks the same.
- **Fits your theme.** The tint is blended over your theme's own title bar, activity bar and status bar colors, like tinted glass. A dark theme gets a soft, dark tint and a light theme gets a pastel one. Text colors are left as your theme made them.
- **Follows theme changes.** Switch themes and every window re-tints to match.
- **Subtle edge line.** A thin, semi-transparent line in the project color marks the edges of the tinted bars.

## Commands

Open the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) and run:

- `Window Tint: Apply Tint` - tint this window (and turn auto-tint back on for it).
- `Window Tint: Pick Another Color` - pick a random color for this project, if two projects look too alike.
- `Window Tint: Remove Tint` - remove the tint and stop auto-tinting this project.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `windowTint.automatic` | `true` | Tint windows automatically when they open. |
| `windowTint.intensity` | `22` | How strongly the project color is blended over the theme (0 = theme unchanged, 60 = strong). |
| `windowTint.targets` | all three | Which parts get the tint: `titleBar`, `activityBar`, `statusBar`. |
| `windowTint.accentBorder` | `true` | Draw the thin edge line in the project color. |

## How it works

VS Code does not let extensions read the active theme's colors, so Window Tint reads the theme's own file (following its `include` chain) to find the original bar colors, then blends the project color into them.
VS Code only lets an extension color a window through the `workbench.colorCustomizations` setting, so the result is written to the project's `.vscode/settings.json`.
Only Window Tint's own keys are added or removed; any other colors you set there are kept.

If a repository tracks `.vscode/settings.json`, the tint shows up as a change in git.
Add the file to `.git/info/exclude`, or run `Window Tint: Remove Tint` in that project.

Windows without a folder open are left alone.

## Development

```sh
npm install
npm test
npx vsce package
code --install-extension window-tint-0.1.0.vsix
```

The icon, README GIF and promo video are rendered from [`promo/`](promo) with Playwright and ffmpeg:

```sh
cd promo && npm install
node render.js icon
node render.js video
node render.js gif
```

## Releasing

Publishing runs in GitHub Actions ([`.github/workflows/publish.yml`](.github/workflows/publish.yml)) when a GitHub Release is published.

1. Bump `version` in `package.json` and push.
2. Create a GitHub Release for that version.

The VS Code Marketplace step uses Trusted Publishing, so no token is stored.
The Open VSX step uses the `OVSX_PAT` repository secret.

## License

[MIT](LICENSE)
