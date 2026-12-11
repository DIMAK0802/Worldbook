# Worldbook

Desktop worldbuilding and manuscript editor for Windows. Includes character and world reference cards, relationship diagrams, maps, timelines, calendars and a rich-text manuscript editor.

## Development

The current application is in `Webbook/` (React, TypeScript, Vite and Tauri/Rust). Older Windows Forms sources are retained at the root for historical compatibility.

Prerequisites: Node.js/npm, Rust (rustup), Microsoft C++ Build Tools with Windows SDK, WebView2 Runtime.

- Install dependencies: `npm ci` and `npm --prefix Webbook ci`
- Development web server: `npm --prefix Webbook run dev`
- Web build: `npm --prefix Webbook run build`
- Desktop build: `build.cmd` (installs the versioned executable in `Portable/Versions`)
- On a fresh checkout, compile the fixed launcher from `Launcher.cs` once using the .NET Framework C# compiler: `csc.exe /target:winexe /optimize+ /out:Portable/Worldbook.exe Launcher.cs` after the desktop build. The launcher reads `Portable/Versions/current.txt`.
- Local component catalog: `npm --prefix Webbook run storybook`

See `AGENTS.md` and `Webbook/MODERNIZATION.md` for development rules and test commands.

User projects, local credentials, caches, backups and generated desktop binaries are intentionally not tracked.
The desktop build also prepares the offline Russian LanguageTool 6.8 runtime in Portable/Tools/LanguageTool, with RuProof vocabulary additions. Distribute that folder together with the executable and launcher; it is not an external web service. See Webbook/proofreading/ruproof/README.md for the dictionary source and license.

## Security and releases

Windows release ZIPs are built from the source commit by GitHub Actions and published with a SHA-256 checksum. See [Releases](https://github.com/DIMAK0802/Worldbook/releases) and [SECURITY.md](SECURITY.md). Extract the ZIP and run Worldbook/Portable/Worldbook.exe; keep the included LanguageTool runtime folder. The source can be inspected independently; the published files are not a guarantee of absence of all vulnerabilities.
