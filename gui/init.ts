import plugin from "@opencode/plugin"
import ui from "@opencode/ui"

const REFRESH_MS = 5 * 60_000
const PAGE_ID = "go-usage"
const RPC_ID = "go-usage"

interface Meter {
  status: "ok" | "rate-limited"
  percent: number
  resetsAt: string
}

interface Meters {
  rolling: Meter
  weekly: Meter
  monthly: Meter
}

type UsageFailure =
  | "no-credential"
  | "unsupported-credential"
  | "unauthorized"
  | "forbidden"
  | "network"
  | "invalid-response"
  | "http"

interface UsageSnapshot {
  ok: boolean
  fetchedAt: number
  meters?: Meters
  error?: string
  reason?: UsageFailure
}

export default plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")
  const Server = ctx.GetService("Server")
  const PluginConsole = ctx.GetService("Console")

  const changed = ctx.CreateSignal()

  let snapshot: UsageSnapshot | undefined
  let refreshing = false
  let disposed = false
  let lastAttempt = 0

  const open = () => Layout.OpenSettings(PAGE_ID)

  const failure = (error: string, reason: UsageFailure = "network"): UsageSnapshot => ({
    ok: false,
    fetchedAt: Date.now(),
    reason,
    error,
  })

  const refresh = async (force = false) => {
    if (disposed || refreshing) return

    refreshing = true
    lastAttempt = Date.now()
    changed.Fire()

    try {
      const res = await Server.RpcAsync<UsageSnapshot | { output?: UsageSnapshot }>(
        RPC_ID,
        "usage",
        { force },
      )
      if (disposed) return

      // The HTTP RPC returns `{ output }`; accept the bare snapshot too.
      const raw = res.json as unknown
      const value =
        raw && typeof raw === "object" && "output" in raw
          ? (raw as { output?: unknown }).output
          : raw

      if (res.ok && value && typeof value === "object" && typeof (value as UsageSnapshot).ok === "boolean") {
        snapshot = value as UsageSnapshot
      } else if (res.ok) {
        snapshot = failure("OpenCode server returned an unexpected usage answer.", "invalid-response")
      } else {
        snapshot = failure(res.error ?? (res.text || `OpenCode server returned HTTP ${res.status}.`))
      }
    } catch (cause) {
      if (!disposed) {
        snapshot = failure(
          cause instanceof Error ? cause.message : "Could not reach the OpenCode server.",
        )
      }
    } finally {
      refreshing = false
      if (!disposed) changed.Fire()
    }
  }

  void refresh()

  const timer = setInterval(() => void refresh(), REFRESH_MS)

  ctx.FocusChanged.Connect((focused) => {
    if (focused && Date.now() - lastAttempt >= 30_000) void refresh()
  })

  ctx.Disposing.Connect(() => {
    disposed = true
    clearInterval(timer)
  })

  // One pill in the session header: a gauge icon, all three meters on a
  // single line, and the two monthly bars underneath. Widths come from the
  // snapshot, so the style rides the same signal as the readout.
  const renderPill = (view: View): UiNode => {
    const pill = (help: string, children: UiNode[]): UiNode =>
      ui.row(
        {
          align: "center",
          gap: 8,
          pl: 8,
          pr: 10,
          py: 3,
          radius: 12,
          fill: "surface-1",
          hover: "surface-hover",
          cursor: "pointer",
          role: "button",
          label: "OpenCode Go usage",
          help,
          onPress: view.Handler(() => open()),
        },
        children,
      )

    const state = snapshot
    if (!state) {
      return pill("OpenCode Go usage: loading", [
        ui.icon("gauge", { size: 16, color: "icon-base" }),
        ui.text("Go …", { size: 11, color: "text-weak" }),
      ])
    }

    if (!state.ok || !state.meters) {
      return pill(`OpenCode Go usage unavailable: ${state.error ?? "unknown error"}`, [
        ui.icon("warning", { size: 16, tone: "warning" }),
        ui.text("Go !", { size: 11, color: "text-weak" }),
      ])
    }

    const meters = state.meters
    const limited =
      meters.rolling.status === "rate-limited" ||
      meters.weekly.status === "rate-limited" ||
      meters.monthly.status === "rate-limited"

    const help = [
      `OpenCode Go: 5h ${meters.rolling.percent}% (resets ${absolute(meters.rolling.resetsAt)})`,
      `weekly ${meters.weekly.percent}% (resets ${absolute(meters.weekly.resetsAt)})`,
      `monthly ${meters.monthly.percent}% (resets ${absolute(meters.monthly.resetsAt)})`,
      `bars: monthly used over ${cycleElapsed(meters.monthly.resetsAt)}% of the cycle elapsed`,
      limited ? "rate limited" : undefined,
      "click for details",
    ]
      .filter(Boolean)
      .join(" · ")

    const readout = ui.text(
      `5h ${pad(meters.rolling.percent)}% · wk ${pad(meters.weekly.percent)}% · mo ${pad(meters.monthly.percent)}%`,
      {
        key: "meters",
        size: 11,
        lineHeight: 13,
        tabular: true,
        color: "text-base",
        noWrap: true,
      },
    )

    const bars = ui.row({ key: "bars", align: "center", gap: 10 }, [
      ui.row({ key: "used-row", align: "center", gap: 3, grow: 1 }, [
        ui.icon("coin", { key: "coin", size: 9, color: "icon-weak" }),
        ui.progressBar({
          key: "used-bar",
          value: clamp(meters.monthly.percent),
          max: 100,
          tone: "accent",
          height: 2,
          grow: 1,
          label: "Monthly usage",
        }),
      ]),
      ui.row({ key: "elapsed-row", align: "center", gap: 3, grow: 1 }, [
        ui.icon("clock", { key: "clock", size: 9, color: "icon-weak" }),
        ui.progressBar({
          key: "elapsed-bar",
          value: cycleElapsed(meters.monthly.resetsAt),
          max: 100,
          tone: "neutral",
          height: 2,
          grow: 1,
          label: "Monthly cycle elapsed",
        }),
      ]),
    ])

    return pill(help, [
      ui.icon(limited ? "warning" : "gauge", {
        key: "gauge",
        size: 16,
        color: limited ? "status-warning" : "icon-base",
      }),
      ui.col({ key: "readout", w: 188, gap: 3 }, [readout, bars]),
    ])
  }

  const fallbackPill = (cause: unknown): UiNode => {
    PluginConsole.Error("go-usage pill render failed", cause)
    return ui.text("Go usage error — see plugin console", {
      size: 11,
      color: "status-danger",
      noWrap: true,
    })
  }

  ctx.AddSlot({
    id: "usage-pill",
    at: "session.header",
    render: (view) => {
      try {
        return view.Memo("go-usage-pill", changed.Version(), () => renderPill(view))
      } catch (cause) {
        return fallbackPill(cause)
      }
    },
  })

  const meterRow = (id: string, title: string, hint: string, meter: Meter | undefined): UiNode =>
    ui.settingsRow(
      {
        key: id,
        id,
        title,
        description: `${hint} ${describe(meter)}`,
      },
      ui.text(meter ? `${Math.round(meter.percent)}%` : "—", {
        size: 12,
        tabular: true,
        color: "text-weak",
      }),
    )

  const renderPage = (view: View): UiNode | null =>
    view.Memo("go-usage-page", changed.Version(), () => {
      const state = snapshot

      const limits: UiNode[] = [
        meterRow("meter-rolling", "5-hour window", "Usage in the rolling 5-hour window.", state?.meters?.rolling),
        meterRow("meter-weekly", "Weekly", "Usage in the current week.", state?.meters?.weekly),
        meterRow("meter-monthly", "Monthly", "Usage in the current billing cycle.", state?.meters?.monthly),
      ]

      const status: UiNode[] = [
        ui.settingsRow({
          key: "last-checked",
          id: "meter-last-checked",
          title: "Last checked",
          description: state ? formatTime(state.fetchedAt) : "Waiting for the first answer.",
        }),
        ui.settingsRow({
          key: "account",
          id: "meter-account",
          title: "Account",
          description:
            "The OpenCode Go credential stored in OpenCode. Switch accounts with /connect.",
        }),
      ]

      if (state && !state.ok) {
        status.push(
          ui.settingsRow({
            key: "problem",
            id: "meter-problem",
            title: "Problem",
            description: state.error ?? "Unknown error.",
          }),
        )
      }

      return ui.col({ w: "full", gap: 16 }, [
        ui.settingsList({ key: "limits", title: "Limits" }, limits),
        ui.settingsList({ key: "status", title: "Status" }, status),
      ])
    })

  ctx.AddSettingsPage({
    id: PAGE_ID,
    title: "OpenCode Go",
    description:
      "Your usage limits from opencode.ai. Each meter is the percentage of that limit you have used.",
    icon: "gauge",
    entries: [
      {
        id: "meter-rolling",
        title: "5-hour window",
        description: "Go usage in the current 5-hour window",
        keywords: "go quota rate limit",
      },
      {
        id: "meter-weekly",
        title: "Weekly",
        description: "Go usage this week",
        keywords: "go quota rate limit",
      },
      {
        id: "meter-monthly",
        title: "Monthly",
        description: "Go usage this month",
        keywords: "go quota rate limit",
      },
    ],
    renderActions: (view) => {
      try {
        return view.Memo("go-usage-refresh", changed.Version(), () =>
          ui.button({
            text: "Refresh",
            variant: "neutral",
            size: "small",
            loading: refreshing,
            onPress: view.Handler(() => {
              void refresh(true)
            }),
          }),
        )
      } catch (cause) {
        PluginConsole.Error("go-usage refresh action render failed", cause)
        return null
      }
    },
    render: (view) => {
      try {
        return renderPage(view)
      } catch (cause) {
        PluginConsole.Error("go-usage settings render failed", cause)
        return ui.text("OpenCode Go usage settings failed to render — see plugin console.", {
          size: 12,
          color: "status-danger",
          wrap: true,
        })
      }
    },
  })

  ctx.AddCommand({
    id: "open",
    title: "OpenCode Go usage",
    description: "Show your 5-hour, weekly and monthly Go limits.",
    keywords: "go quota limits usage subscription",
    group: "OpenCode Go",
    slash: { name: "go-usage" },
    run: open,
  })
})

/** Pads to two digits so the columns line up. */
function pad(value: number): string {
  return String(Math.round(value)).padStart(2, "0")
}

/** Keeps a percentage inside 0–100, rounded to one decimal. */
function clamp(percent: number): number {
  return Math.min(100, Math.max(0, Math.round(percent * 10) / 10))
}

/** How much of the monthly cycle has already gone, as a percentage. */
function cycleElapsed(iso: string): number {
  const end = Date.parse(iso)
  if (!Number.isFinite(end)) return 0

  // The cycle starts on the same day of the previous month. Set the day after
  // the month so a 31st never overflows into the following month.
  const finish = new Date(end)
  const day = finish.getDate()
  const start = new Date(finish)
  start.setDate(1)
  start.setMonth(start.getMonth() - 1)
  start.setDate(Math.min(day, new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()))

  const span = end - start.getTime()
  if (!(span > 0)) return 0

  return clamp(((Date.now() - start.getTime()) / span) * 100)
}

function two(value: number): string {
  return String(value).padStart(2, "0")
}

function formatTime(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return "unknown"
  return `${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`
}

function describe(meter: Meter | undefined): string {
  if (!meter) return "Waiting for the first answer."

  if (meter.status === "rate-limited") {
    return `Rate limited. Resets ${relative(meter.resetsAt)} (${absolute(meter.resetsAt)}).`
  }

  if (meter.percent === 0) {
    return `No usage yet. Resets ${relative(meter.resetsAt)} (${absolute(meter.resetsAt)}).`
  }

  return `Resets ${relative(meter.resetsAt)} (${absolute(meter.resetsAt)}).`
}

// Rune's plugin sandbox has no `Intl`, so relative and absolute times are
// formatted by hand instead of through Intl.RelativeTimeFormat / toLocaleString.
function relative(iso: string): string {
  const target = Date.parse(iso)
  if (!Number.isFinite(target)) return "soon"

  const delta = target - Date.now()
  const abs = Math.abs(delta)

  const units: ReadonlyArray<[string, number]> = [
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
    ["second", 1_000],
  ]

  const [unit, size] = units.find(([, size]) => abs >= size) ?? ["second", 1_000]
  const value = Math.max(1, Math.round(abs / size))
  const label = value === 1 ? unit : `${unit}s`
  return delta >= 0 ? `in ${value} ${label}` : `${value} ${label} ago`
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function absolute(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "unknown"

  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${two(date.getHours())}:${two(date.getMinutes())}`
}
