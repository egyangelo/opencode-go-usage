# opencode-go-usage

Live **OpenCode Go** usage meters in the OpenCode Desktop titlebar, so you do not have to open
the website to see how much of your subscription you have used.

The plugin adds one pill to the sidebar footer: a gauge icon, then all three meters and the days
left in your billing cycle, always visible — no hover needed.

```
(gauge) (coin)  ▬▬▬▬▬▬░░░░░░░░░░  monthly used
        (clock) ▬▬▬▬▬░░░░░░░░░░░  cycle elapsed
        5h - 04% - 00h14m
        wk - 18% - 01dys
        mo - 38% - 07dys
```

Each line is the meter, the percentage used, and the time until that meter resets (`00h14m`
for the 5-hour window, whole days for the weekly and monthly meters). The two bars above the
lines compare the month: a coin marks monthly usage, a clock marks how much of the monthly
cycle has already gone. When the coin bar runs ahead of the clock bar you are spending the
month faster than it is passing.

Which slot it lands in follows your layout: with **Side tabs** the pill sits at the bottom of the
sidebar and stays expanded. With **Top tabs** it moves to the right end of the titlebar, where
the host keeps pills icon-first and the label appears on hover as one line with ` | ` between
the meters.

Clicking the pill opens **Settings → OpenCode Go**, where each meter has its own row, a
human-readable reset time, and a manual refresh button. The same page is reachable from the
command palette (`OpenCode Go usage`) and the `/go-usage` slash command.

## What it reads

- The plugin asks the OpenCode server for the active `opencode-go` connection
  (`integration.connection.active("opencode-go")`), resolves it server-side, and calls
  `GET https://opencode.ai/inference/go/v1/usage` with the resulting key.
- The key never leaves the server process, is never written to disk or logs, and is never
  shown in the UI. Nothing is sent anywhere except `opencode.ai`.
- No usage history is stored. The only state is an in-memory snapshot for the current app run.

That means the plugin uses the same credential OpenCode already uses for Go models. Sign in to
Go as you normally would (`/connect`, then pick a Go model); there is no separate token to paste.

## Refresh behavior

- First answer on startup, then a refresh every 5 minutes while the app is open.
- Also refreshes when the window becomes visible again after being away for 30 seconds.
- The server caches successes for 60 seconds, so several open windows share one request.
- A failed request is never rendered as `0%`. The pill switches to a warning icon and its hover
  label says the data is unavailable, while the settings page shows the actual problem (no
  credential, rejected key, no subscription, network, bad payload).
- A credential change (`credential.updated` / `credential.switched` for `opencode-go`) clears the
  cache immediately, so the previous account's numbers do not linger.

## Requirements

- OpenCode Desktop **2.5.x** (the GUI plugin API is experimental and versioned with the app).
  The plugin pins `@opencode/plugin` to the matching version.
- An OpenCode Go subscription and an active `opencode-go` credential.
- Node.js 22+ and git for the checkout route; the plugin manager route brings its own install.

## Install from a checkout

This is the supported route today; the plugin is not on npm.

```bash
git clone https://github.com/egyangelo/opencode-go-usage ~/src/opencode-go-usage
cd ~/src/opencode-go-usage
npm install        # installs the plugin's dependencies (the GUI bundle is committed)
```

Add the checkout's absolute path to the `plugins` array in the **global** config:

- Linux/macOS: `~/.config/opencode/opencode.json` (`$XDG_CONFIG_HOME/opencode/opencode.json` if set)
- Windows: `%USERPROFILE%\.config\opencode\opencode.json`

```json
{
  "plugins": [
    "/absolute/path/to/opencode-go-usage"
  ]
}
```

On Windows use forward slashes in the JSON path, for example
`C:/Users/you/src/opencode-go-usage`. The desktop app reads plugins from the global config, not
from `cli.json`. Absolute paths avoid any ambiguity about the working directory.
`{ "package": "/absolute/path/...", "options": {} }` works too if you prefer the object form.

Restart the app (or open a new window with Ctrl+Shift+N). You should see the pill and
**Settings → OpenCode Go** in Preferences. With the **Side tabs** layout the pill sits at the
bottom of the sidebar and stays expanded; with **Top tabs** it sits in the titlebar, where the
host keeps it icon-first and shows the label on hover.

To remove it, delete the entry from `plugins` and restart.

> `opencode plugin add https://github.com/egyangelo/opencode-go-usage` is meant to do this
> automatically, but the Desktop 2.5.1 CLI fails to run npm for a git dependency
> (`Unrecognized flag … in command opencode`), so use the checkout route until that is fixed.

## Update

```bash
cd ~/src/opencode-go-usage
git pull
npm install   # only needed when dependencies change
```

The committed `dist/` is what the app loads; run `npm run build` only if you change `src/gui.tsx`.

## Troubleshooting

| Pill text | Meaning |
| --- | --- |
| `5h - 04% - 00h14m` / `wk - 18% - 01dys` / `mo - 38% - 07dys` | Working. Each line is the meter, the percentage used, and the time until its reset. |
| `Go …` | First request in flight. |
| `Go !` | No usable data. Open the page for the reason. |

- **No OpenCode Go credential found** — sign in to Go in OpenCode first.
- **OpenCode rejected the Go key** — the stored credential is no longer valid; reconnect.
- **This account does not have an active OpenCode Go subscription** — the key works but the
  account has no Go plan.
- **opencode.ai did not answer in time** — network or outage; the next refresh retries.
- If the pill never appears, check **Settings → Extensions → Plugins** and the app logs. The GUI
  bundle must be the prebuilt CommonJS file `dist/gui-experimental.cjs`; a TypeScript source is
  never loaded as a GUI entry.

## Development

```bash
npm run typecheck   # tsc --noEmit
npm run build       # vite build -> dist/gui-experimental.cjs
```

Layout:

- `src/index.ts` — server entry: registers the RPC method, clears the cache on credential events.
- `src/usage.ts` — credential resolution, HTTP call, parsing, cache. No UI imports.
- `src/rpc.ts` — portable RPC contract shared by both sides (plain object, no runtime import).
- `src/gui.tsx` — sidebar pill, settings page, command, and the injected CSS that keeps the pill
  expanded (the `Style` registry). The CSS targets the host's `data-slot` attributes and our
  pill's `aria-label` prefix, so re-check it after an app upgrade.
- `vite.config.ts` — `gui()` preset from `@opencode/plugin/gui/vite`.

`@opencode/plugin` is pinned to the desktop version it targets. The GUI bundle treats
`@opencode/plugin/gui`, `solid-js` and the rest of the app's modules as external, as required by
the host.

## License

MIT
