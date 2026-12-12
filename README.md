# opencode-go-usage

Live **OpenCode Go** usage meters in the OpenCode Desktop titlebar, so you do not have to open
the website to see how much of your subscription you have used.

The plugin adds one pill to the sidebar footer: a gauge icon, then all three meters and the days
left in your billing cycle, always visible — no hover needed.

```
(gauge) 5h - 04% - 00h14m
        wk - 18% - 01dys
        mo - 38% - 07dys
```

Each line is the meter, the percentage used, and the time until that meter resets (`00h14m`
for the 5-hour window, whole days for the weekly and monthly meters).

Which slot it lands in follows your layout: with **Side tabs** the pill sits at the bottom of the
sidebar and stays expanded. With **Top tabs** it moves to the right end of the titlebar, where
the host keeps pills icon-first and the label appears on hover.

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
- An OpenCode Go subscription and an active `opencode-go` credential.

## Install from a local checkout

```bash
git clone <this-repo> ~/src/opencode-go-usage
cd ~/src/opencode-go-usage
npm install        # installs dev dependencies and runs the GUI build
npm run build      # ensures dist/gui-experimental.cjs is current
```

Add the checkout to the **global** config (`~/.config/opencode/opencode.json`). The desktop app
reads GUI plugins from the global config, not from `cli.json`:

```json
{
  "plugins": [
    "/absolute/path/to/opencode-go-usage"
  ]
}
```

Use `{ "package": "/absolute/path/to/opencode-go-usage", "options": {} }` if you prefer the
object form. Absolute paths avoid any ambiguity about the working directory.

Restart the app (or open a new window with Ctrl+Shift+N). You should see the pill and
**Settings → OpenCode Go** in Preferences. If you use the **Side tabs** layout, the pill appears
at the bottom of the sidebar instead of the titlebar; switch to **Top tabs** for the titlebar.

To remove it, delete the entry from `plugins` and restart.

## Install from Git

If the repository ships `dist/` (it is committed on purpose), OpenCode's plugin manager can
install it like any Git package:

```bash
opencode plugin add <git-url>
```

`prepare` runs `vite build`, so a fresh clone builds the GUI bundle on install. The plugin is
not published to npm; a local path or Git URL is the supported path today.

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
