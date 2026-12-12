import type { Rpc } from "@opencode/plugin"

/**
 * Contract between the server part (which owns the credential and talks to
 * opencode.ai) and the GUI part (which only renders the result).
 *
 * The definition is a plain object: the GUI bundle must not import a runtime
 * from `@opencode/plugin`, and the shape is validated by both sides.
 */
const meter = {
  type: "object",
  properties: {
    status: { type: "string" },
    percent: { type: "number" },
    resetsAt: { type: "string" },
  },
  required: ["status", "percent", "resetsAt"],
  additionalProperties: false,
} as const

export const GoUsage = {
  id: "go-usage",
  methods: {
    usage: {
      input: {
        type: "object",
        properties: {
          /** Bypass the short server-side cache. */
          force: { type: "boolean" },
        },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          /** Unix milliseconds when the answer was produced. */
          fetchedAt: { type: "number" },
          meters: {
            type: "object",
            properties: {
              rolling: meter,
              weekly: meter,
              monthly: meter,
            },
            required: ["rolling", "weekly", "monthly"],
            additionalProperties: false,
          },
          /** Human-readable failure detail; omitted on success. */
          error: { type: "string" },
          /** Stable failure code; omitted on success. */
          reason: { type: "string" },
        },
        required: ["ok", "fetchedAt"],
        additionalProperties: false,
      },
    },
  },
  events: {},
} satisfies Rpc.PortableDefinition

export interface Meter {
  status: "ok" | "rate-limited"
  percent: number
  resetsAt: string
}

export interface Meters {
  rolling: Meter
  weekly: Meter
  monthly: Meter
}

export type UsageFailure =
  | "no-credential"
  | "unsupported-credential"
  | "unauthorized"
  | "forbidden"
  | "network"
  | "invalid-response"
  | "http"

export interface UsageSnapshot {
  ok: boolean
  fetchedAt: number
  meters?: Meters
  error?: string
  reason?: UsageFailure
}
