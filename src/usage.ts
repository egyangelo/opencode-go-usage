import type { UsageFailure, UsageSnapshot } from "./rpc.js"

const USAGE_URL = "https://opencode.ai/inference/go/v1/usage"
const INTEGRATION_ID = "opencode-go"
const SUCCESS_TTL_MS = 60_000
const FAILURE_TTL_MS = 15_000
const REQUEST_TIMEOUT_MS = 10_000

/** The slice of the plugin context this module needs; keeps the fetch code testable. */
export interface UsageContext {
  integration: {
    connection: {
      active(integrationID: string): Promise<ConnectionLike | undefined>
      resolve(connection: ConnectionLike): Promise<CredentialLike | undefined>
    }
  }
}

interface ConnectionLike {
  type: string
  name?: string
  id?: string
  method?: string
}

interface CredentialLike {
  type: string
  key?: string
}

interface MeterLike {
  status?: unknown
  percent?: unknown
  resetsAt?: unknown
}

let cached: { value: UsageSnapshot; expiresAt: number } | undefined
let inflight: Promise<UsageSnapshot> | undefined

/**
 * Reads the current Go meters. Successes are cached for a minute, failures for
 * fifteen seconds, and concurrent windows share one request.
 */
export function getUsage(ctx: UsageContext, force = false): Promise<UsageSnapshot> {
  const now = Date.now()

  if (!force && cached && now < cached.expiresAt) return Promise.resolve(cached.value)
  if (inflight) return inflight

  inflight = fetchUsage(ctx)
    .then((value) => {
      cached = { value, expiresAt: Date.now() + (value.ok ? SUCCESS_TTL_MS : FAILURE_TTL_MS) }
      return value
    })
    .finally(() => {
      inflight = undefined
    })

  return inflight
}

/** Drops the cache; used when a credential changes under a running server. */
export function clearUsageCache(): void {
  cached = undefined
}

async function fetchUsage(ctx: UsageContext): Promise<UsageSnapshot> {
  const credential = await readCredential(ctx)

  if (!credential.ok) {
    return failure(credential.reason, credential.error)
  }

  let response: Response
  try {
    response = await fetch(USAGE_URL, {
      headers: {
        Authorization: `Bearer ${credential.key}`,
        "User-Agent": "opencode-go-usage/0.1.0",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (cause) {
    return failure(
      "network",
      cause instanceof Error && cause.name === "TimeoutError"
        ? "opencode.ai did not answer in time."
        : "Could not reach opencode.ai.",
    )
  }

  if (response.status === 401) {
    return failure("unauthorized", "OpenCode rejected the Go key. Reconnect with /connect.")
  }

  if (response.status === 403) {
    return failure("forbidden", await forbiddenMessage(response))
  }

  if (!response.ok) {
    return failure("http", `opencode.ai returned HTTP ${response.status}.`)
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return failure("invalid-response", "opencode.ai returned a response that was not JSON.")
  }

  const meters = parseMeters(body)
  if (!meters) return failure("invalid-response", "opencode.ai returned an unexpected usage payload.")

  return { ok: true, fetchedAt: Date.now(), meters }
}

type CredentialResult =
  | { ok: true; key: string }
  | { ok: false; reason: UsageFailure; error: string }

async function readCredential(ctx: UsageContext): Promise<CredentialResult> {
  let connection: ConnectionLike | undefined
  try {
    connection = await ctx.integration.connection.active(INTEGRATION_ID)
  } catch (cause) {
    return {
      ok: false,
      reason: "unsupported-credential",
      error: cause instanceof Error ? cause.message : "Could not read the OpenCode credential store.",
    }
  }

  if (connection?.type === "credential") {
    const credential = await ctx.integration.connection.resolve(connection).catch(() => undefined)
    if (credential?.type === "key" && credential.key) return { ok: true, key: credential.key }
    return {
      ok: false,
      reason: "unsupported-credential",
      error: "The active OpenCode Go credential is not an API key.",
    }
  }

  // A workspace may supply the key through an environment variable instead of
  // the credential store. `Connection.EnvInfo.name` is that variable's name.
  const envName = connection?.type === "env" ? connection.name : undefined
  const envKey =
    envName && /^[A-Za-z_][A-Za-z0-9_]*$/.test(envName) ? process.env[envName] : undefined

  if (envKey) return { ok: true, key: envKey }

  return {
    ok: false,
    reason: "no-credential",
    error: "No OpenCode Go credential found. Sign in with /connect, then select an OpenCode Go model.",
  }
}

async function forbiddenMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: unknown } }
    const message = body?.error?.message
    if (typeof message === "string" && message.trim()) return message
  } catch {
    // Keep the generic message when the body is not the documented JSON error.
  }
  return "This account does not have an active OpenCode Go subscription."
}

function parseMeters(body: unknown): UsageSnapshot["meters"] | undefined {
  if (!body || typeof body !== "object") return undefined
  const usage = (body as { usage?: unknown }).usage
  if (!usage || typeof usage !== "object") return undefined

  const rolling = parseMeter((usage as Record<string, unknown>).rolling)
  const weekly = parseMeter((usage as Record<string, unknown>).weekly)
  const monthly = parseMeter((usage as Record<string, unknown>).monthly)

  if (!rolling || !weekly || !monthly) return undefined
  return { rolling, weekly, monthly }
}

function parseMeter(value: unknown) {
  if (!value || typeof value !== "object") return undefined
  const meter = value as MeterLike
  if (typeof meter.percent !== "number" || !Number.isFinite(meter.percent)) return undefined
  if (typeof meter.resetsAt !== "string" || !meter.resetsAt) return undefined

  return {
    status: meter.status === "rate-limited" ? ("rate-limited" as const) : ("ok" as const),
    percent: Math.min(100, Math.max(0, meter.percent)),
    resetsAt: meter.resetsAt,
  }
}

function failure(reason: UsageFailure, error: string): UsageSnapshot {
  return { ok: false, fetchedAt: Date.now(), reason, error }
}
