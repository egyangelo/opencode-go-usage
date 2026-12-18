# opencode-go-usage

Live **OpenCode Go** usage meters in OpenCode Desktop, so you do not have to open the
website to see how much of your subscription you have used.

The plugin adds one pill at the end of the session header: a gauge icon, the three meters on
one line, and two thin bars underneath.

```
(gauge) 5h 05% · wk 28% · mo 68%
        (coin)  ▬▬▬▬▬▬░░░░░░░░░░  monthly used
        (clock) ▬▬▬▬▬░░░░░░░░░░░  cycle elapsed
```

- Each line is the meter and the percentage used. Hover the pill for the reset countdowns
  and absolute reset times of every meter.
- The two bars compare the month: a coin marks monthly usage, a clock marks how much of the
  monthly cycle has already gone. When the coin bar runs ahead of the clock bar you are
  spending the month faster than it is passing.

Clicking the pill opens **Settings → OpenCode Go**, where each meter has its own row, a
human-readable reset time, and a manual Refresh button. The same page is reachable from the
command palette (`OpenCode Go usage`) and the `/go-usage` slash command.

## What it reads

- The GUI calls the server part over RPC (`go-usage` / `usage`).
- The server part asks the OpenCode server for the active `opencode-go` connection
  (`integration.connection.active("opencode-go")`), resolves it server-side, and calls
  `GET https://opencode.ai/inference/go/v1/usage` with the resulting key.
- The key never leaves the server process, is never written to disk or logs, and is never
  shown in the UI. Nothing is sent anywhere except `opencode.ai`.
- No usage history is stored. The only state is an in-memory snapshot for the current app run.

Sign in to Go as you normally would (`/connect`, then pick a Go model); there is no separate
token to paste.

## Refresh behavior

- First answer on startup, then a refresh every 5 minutes while the app is open.
- Also refreshes when the window regains focus after 30 seconds.
- The server caches successes for 60 seconds, so several open windows share one request.
- A failed request is never rendered as `0%`. The pill shows a warning icon and its hover
  label says the data is unavailable, while the settings page shows the actual problem (no
  credential, rejected key, no subscription, network, bad payload).
- A credential change (`credential.updated` / `credential.switched` for `opencode-go`)
  clears the cache immediately, so the previous account's numbers do not linger.

## Requirements

- OpenCode Desktop **2.6.4+** (plugin GUI contract `1.22`). OpenCode Desktop 2.6.4 no longer
  loads the legacy Electron `.cjs` GUI bundles built with the old `@opencode/plugin/gui`;
  this plugin ships a Psychoscript GUI (`gui/plugin.toml` + `gui/init.ts`) instead.
- An OpenCode Go subscription and an active `opencode-go` credential.
- Node.js 22+ and git for the checkout (the app loads the GUI TypeScript directly).

## Install from a checkout

```sh
git clone https://github.com/egyangelo/opencode-go-usage ~/src/opencode-go-usage
cd ~/src/opencode-go-usage
npm install        # only needed for typechecking or development
```

Add the checkout's absolute path to the `plugins` array in the **global** config:

- Linux/macOS: `~/.config/opencode/opencode.json` (`$XDG_CONFIG_HOME/opencode/opencode.json` if set)
- Windows: `%USERPROFILE%\.config\opencode\opencode.json`

```jsonc
{
  "plugins": [
    "/absolute/path/to/opencode-go-usage"
  ]
}
```

On Windows use forward slashes in the JSON path, for example
`C:/Users/you/src/opencode-go-usage`. The desktop app reads plugins from the global config,
not from `cli.json`. Absolute paths avoid any ambiguity about the working directory.
`{ "package": "/absolute/path/...", "options": {} }` works too.

On first run OpenCode Desktop asks to enable **OpenCode Go Usage** and lists its requested
capability, `server-rpc` (calling the plugin's server RPC method). After enabling, the pill
appears in the session header and **Settings → OpenCode Go** appears in Preferences.

To remove it, delete the entry from `plugins`, and turn it off or uninstall it in
**Settings → Extensions → Plugins**.

## Update

```sh
cd ~/src/opencode-go-usage
git pull
npm install   # only needed when dependencies change
```

Use **Reload** for the plugin in **Settings → Extensions → Plugins**, or restart the app.

## Development

```sh
npm run typecheck   # tsc --noEmit && tsc --noEmit -p gui/tsconfig.json
```

Layout:

- `src/index.ts` — server entry: registers the RPC method, clears the cache on credential events.
- `src/usage.ts` — credential resolution, HTTP call, parsing, cache. No UI imports.
- `src/rpc.ts` — portable RPC contract shared by the server and GUI.
- `gui/plugin.toml` — Psychoscript GUI manifest (id `go-usage`, contract `1.22`, `server-rpc`).
- `gui/init.ts` — window half: session-header pill, settings page, refresh command, and the
  `/go-usage` slash command.
- `gui/icons/` — `gauge.svg` and `coin.svg`; the clock uses the app's built-in `clock` icon.

There is no build step: OpenCode Desktop loads `gui/plugin.toml` and strips types from
`gui/init.ts`. Rune's plugin sandbox has no `Intl`, so dates and relative times are formatted
by hand in `gui/init.ts`.

## Troubleshooting

| Pill text | Meaning |
| --- | --- |
| `5h 05% · wk 28% · mo 68%` with the two bars | Working. |
| `Go …` | First request in flight. |
| `Go !` | No usable data. Open the page for the reason. |

- **No OpenCode Go credential found** — sign in to Go in OpenCode first.
- **OpenCode rejected the Go key** — the stored credential is no longer valid; reconnect.
- **This account does not have an active OpenCode Go subscription** — the key works but
  the account has no Go plan.
- **opencode.ai did not answer in time** — network or outage; the next refresh retries.
- If the pill never appears, check **Settings → Extensions → Plugins** and the plugin
  console. The GUI part must be `gui/plugin.toml` at the package's `./gui-experimental`
  export, and the plugin must be enabled for the current file hash.

## License

MIT
