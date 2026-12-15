import { Command, Plugin, SettingsPage, Style, TitlebarItem } from "@opencode/plugin/gui"
import { createSignal, onCleanup } from "solid-js"
import type { Meter, UsageSnapshot } from "./rpc.js"
import { GoUsage } from "./rpc.js"

const REFRESH_MS = 5 * 60_000
const PAGE_ID = "go-usage"

// The host keeps titlebar pills collapsed to their icon until hover. In the
// sidebar footer this pill is the usage readout itself, so hold it open, give
// the icon room, and lay the label out on its own lines.
const PILL_CSS = `
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) {
  width: max-content !important;
  max-width: 100% !important;
  height: auto !important;
  border-radius: 14px !important;
  transition: none !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]):hover {
  width: max-content !important;
  height: auto !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) > button {
  height: auto !important;
  min-height: 28px;
  padding: 7px 12px 7px 8px;
  gap: 10px;
  align-items: center !important;
  justify-content: flex-start !important;
  text-align: left !important;
  border-radius: 14px !important;
  transition: none !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) > button > span:not([data-slot]) {
  width: 18px !important;
  height: 18px !important;
  margin-top: 0;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) [data-slot="titlebar-update-label"] {
  display: block !important;
  opacity: 1 !important;
  transform: none !important;
  translate: none !important;
  white-space: pre !important;
  margin: 0 !important;
  line-height: 15px;
  text-align: left !important;
  font-variant-numeric: tabular-nums;
  transition: none !important;
}
`

// Two thin bars below the readout, each with its own icon in the gutter: a coin
// for monthly usage, a clock for the share of the monthly cycle already gone.
// Widths come from the snapshot, so the style is contributed reactively rather
// than once at startup. The label spans the bars absolutely, so both keep
// rounded ends; padding on the label and a background layer per icon make room.
const BAR_SELECTOR =
  '[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) [data-slot="titlebar-update-label"]'

// 10px glyphs drawn as inline SVG so they need no host icon registry. The tint
// is fixed because a data URI cannot resolve currentColor.
const COIN_ICON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Ccircle cx='5' cy='5' r='1.7'/%3E%3C/svg%3E\")"
const CLOCK_ICON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1' stroke-linecap='round'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Cpath d='M5 2.6V5l1.7 1'/%3E%3C/svg%3E\")"

function barCss(used: number, elapsed: number): string {
  return `
${BAR_SELECTOR} {
  position: relative;
  padding-bottom: 28px;
  background-image: ${COIN_ICON}, ${CLOCK_ICON};
  background-position: left 0 bottom 18px, left 0 bottom 4px;
  background-size: 10px 10px;
  background-repeat: no-repeat;
}
${BAR_SELECTOR}::before,
${BAR_SELECTOR}::after {
  content: "";
  position: absolute;
  left: 14px;
  right: 0;
  height: 3px;
  border-radius: 999px;
}
${BAR_SELECTOR}::before {
  bottom: 21.5px;
  background: linear-gradient(90deg, currentColor ${used}%, color-mix(in srgb, currentColor 16%, transparent) ${used}%);
}
${BAR_SELECTOR}::after {
  bottom: 7.5px;
  background: linear-gradient(90deg, color-mix(in srgb, currentColor 55%, transparent) ${elapsed}%, color-mix(in srgb, currentColor 12%, transparent) ${elapsed}%);
}
`
}

/** Whether the host mounted the pill in the titlebar rather than the sidebar footer. */
function pillIsHorizontal(): boolean {
  if (typeof document === "undefined") return false

  const button = document.querySelector('[data-slot="titlebar-update"] > button[aria-label^="OpenCode Go"]')
  if (!button) return false

  return !button.closest('[data-slot="vertical-tabs-footer"]')
}

export default Plugin.define({
  setup(ctx) {
    ctx.add(Style, PILL_CSS)

    const [snapshot, setSnapshot] = createSignal<UsageSnapshot | undefined>()
    const [refreshing, setRefreshing] = createSignal(false)

    // The host shows the same label in the titlebar (one line) and in the
    // sidebar footer (our CSS keeps its newlines). Only the titlebar needs
    // " | " between meters, and the host exposes no layout state, so follow
    // where the host actually mounts the pill.
    const [horizontal, setHorizontal] = createSignal(false)

    ctx.add(Style, () => {
      const monthly = snapshot()?.meters?.monthly
      if (!monthly) return undefined
      return barCss(clamp(monthly.percent), cycleElapsed(monthly.resetsAt))
    })

    let disposed = false
    let lastAttempt = 0

    const refresh = async (force = false) => {
      if (disposed || refreshing()) return

      setRefreshing(true)
      lastAttempt = Date.now()

      try {
        const next = (await ctx.client.rpc(GoUsage).usage({ force })) as UsageSnapshot
        if (!disposed) setSnapshot(next)
      } catch (cause) {
        if (!disposed) {
          setSnapshot({
            ok: false,
            fetchedAt: Date.now(),
            reason: "network",
            error: cause instanceof Error ? cause.message : "Could not reach the OpenCode server.",
          })
        }
      } finally {
        if (!disposed) setRefreshing(false)
      }
    }

    void refresh()

    const timer = setInterval(() => void refresh(), REFRESH_MS)
    const onVisible = () => {
      if (typeof document === "undefined" || document.visibilityState !== "visible") return
      if (Date.now() - lastAttempt < 30_000) return
      void refresh()
    }
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible)

    // The pill is remounted when the user switches between side and top tabs,
    // so a debounced observer re-reads its mount point instead of polling.
    let layoutTimer: ReturnType<typeof setTimeout> | undefined
    const syncLayout = () => {
      if (layoutTimer !== undefined) return
      layoutTimer = setTimeout(() => {
        layoutTimer = undefined
        setHorizontal(pillIsHorizontal())
      }, 250)
    }
    const layoutObserver =
      typeof document === "undefined" ? undefined : new MutationObserver(syncLayout)
    if (layoutObserver && document.body) {
      layoutObserver.observe(document.body, { childList: true, subtree: true })
      syncLayout()
    }

    onCleanup(() => {
      disposed = true
      clearInterval(timer)
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible)
      layoutObserver?.disconnect()
      if (layoutTimer !== undefined) clearTimeout(layoutTimer)
    })

    const open = () => ctx.layout.settings(PAGE_ID)

    ctx.add(TitlebarItem, (): TitlebarItem | undefined => {
      const state = snapshot()

      if (!state) {
        return {
          id: "usage",
          label: "Go …",
          title: "OpenCode Go usage: loading",
          icon: "speed-test",
          busy: true,
        }
      }

      if (!state.ok || !state.meters) {
        return {
          id: "usage",
          label: "Go !",
          title: `OpenCode Go usage unavailable: ${state.error ?? "unknown error"}`,
          icon: "warning",
          run: open,
        }
      }

      const meters = state.meters
      const limited =
        meters.rolling.status === "rate-limited" ||
        meters.weekly.status === "rate-limited" ||
        meters.monthly.status === "rate-limited"

      const lines = [
        `5h - ${pad(meters.rolling.percent)}% - ${clockLeft(meters.rolling.resetsAt)}`,
        `wk - ${pad(meters.weekly.percent)}% - ${dayLeft(meters.weekly.resetsAt)}`,
        `mo - ${pad(meters.monthly.percent)}% - ${dayLeft(meters.monthly.resetsAt)}`,
      ]

      return {
        id: "usage",
        // The sidebar keeps one meter per line; the titlebar shows them on one
        // line, where a separator is the only thing marking where one ends.
        label: horizontal() ? lines.join(" | ") : lines.join("\n"),
        title: [
          `OpenCode Go: 5h ${meters.rolling.percent}% (resets ${absolute(meters.rolling.resetsAt)})`,
          `weekly ${meters.weekly.percent}% (resets ${absolute(meters.weekly.resetsAt)})`,
          `monthly ${meters.monthly.percent}% (resets ${absolute(meters.monthly.resetsAt)})`,
          horizontal() ? undefined : `bars: monthly used over ${cycleElapsed(meters.monthly.resetsAt)}% of the cycle elapsed`,
          limited ? "rate limited" : undefined,
          "click for details",
        ]
          .filter(Boolean)
          .join(" · "),
        icon: limited ? "warning" : "speed-test",
        run: open,
      }
    })

    const MeterRow = (props: { id: string; title: string; hint: string; meter: Meter | undefined }) => (
      <ctx.ui.SettingsRow
        id={props.id}
        title={props.title}
        description={
          <span>
            {props.hint} {describe(props.meter)}
          </span>
        }
      >
        <span>{props.meter ? `${Math.round(props.meter.percent)}%` : "—"}</span>
      </ctx.ui.SettingsRow>
    )

    const UsagePage = () => {
      const state = snapshot()

      return (
        <ctx.ui.SettingsLayout
          title="OpenCode Go"
          description="Your usage limits from opencode.ai. Each meter is the percentage of that limit you have used."
          actions={
            <ctx.ui.Button
              variant="neutral"
              size="small"
              busy={refreshing()}
              onClick={() => void refresh(true)}
            >
              Refresh
            </ctx.ui.Button>
          }
        >
          <ctx.ui.SettingsSection title="Limits">
            <MeterRow
              id="meter-rolling"
              title="5-hour window"
              hint="Usage in the rolling 5-hour window."
              meter={state?.meters?.rolling}
            />
            <MeterRow
              id="meter-weekly"
              title="Weekly"
              hint="Usage in the current week."
              meter={state?.meters?.weekly}
            />
            <MeterRow
              id="meter-monthly"
              title="Monthly"
              hint="Usage in the current billing cycle."
              meter={state?.meters?.monthly}
            />
          </ctx.ui.SettingsSection>

          <ctx.ui.SettingsSection title="Status">
            <ctx.ui.SettingsRow
              title="Last checked"
              description={
                state
                  ? new Date(state.fetchedAt).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })
                  : "Waiting for the first answer."
              }
            />
            <ctx.ui.SettingsRow
              title="Account"
              description="The OpenCode Go credential stored in OpenCode. Switch accounts with /connect."
            />
            {state && !state.ok ? (
              <ctx.ui.SettingsRow title="Problem" description={state.error ?? "Unknown error."} />
            ) : null}
          </ctx.ui.SettingsSection>
        </ctx.ui.SettingsLayout>
      )
    }

    ctx.add(SettingsPage, {
      id: PAGE_ID,
      title: "OpenCode Go",
      entries: [
        { id: "meter-rolling", title: "5-hour window", description: "Go usage in the current 5-hour window", keywords: "go quota rate limit" },
        { id: "meter-weekly", title: "Weekly", description: "Go usage this week", keywords: "go quota rate limit" },
        { id: "meter-monthly", title: "Monthly", description: "Go usage this month", keywords: "go quota rate limit" },
      ],
      render: () => <UsagePage />,
    })

    ctx.add(
      Command,
      (): Command => ({
        id: "open",
        title: "OpenCode Go usage",
        description: "Show your 5-hour, weekly and monthly Go limits.",
        keywords: "go quota limits usage subscription",
        group: "OpenCode Go",
        slash: { name: "go-usage" },
        run: open,
      }),
    )
  },
})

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

/** Pads to two digits so the columns line up. */
function pad(value: number): string {
  return String(Math.round(value)).padStart(2, "0")
}

/** Keeps a percentage inside 0–100, rounded to one decimal for CSS. */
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

/** Time left in a few-hour window, such as `02h03m`. */
function clockLeft(iso: string): string {
  const target = Date.parse(iso)
  if (!Number.isFinite(target)) return "?"

  const minutes = Math.max(0, Math.floor((target - Date.now()) / 60_000))
  return `${pad(Math.floor(minutes / 60))}h${pad(minutes % 60)}m`
}

/** Time left in days, such as `07dys`, or hours under a day. */
function dayLeft(iso: string): string {
  const target = Date.parse(iso)
  if (!Number.isFinite(target)) return "?"

  const minutes = Math.max(0, Math.floor((target - Date.now()) / 60_000))
  const days = Math.round(minutes / 1_440)

  if (days >= 1) return `${pad(days)}dys`
  return `${pad(Math.floor(minutes / 60))}h`
}

function relative(iso: string): string {
  const target = Date.parse(iso)
  if (!Number.isFinite(target)) return "soon"

  const delta = target - Date.now()
  const abs = Math.abs(delta)

  const units: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
    ["second", 1_000],
  ]

  const [unit, size] = units.find(([, size]) => abs >= size) ?? ["second", 1_000]
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(Math.round(delta / size), unit)
}

function absolute(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "unknown"

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}
