import { Plugin } from "@opencode/plugin"
import { GoUsage } from "./rpc.js"
import { clearUsageCache, getUsage } from "./usage.js"

export default Plugin.define({
  id: "go-usage",
  async setup(ctx) {
    const registration = await ctx.rpc.register(GoUsage, {
      usage: async (input) => {
        const force = (input as { force?: boolean } | undefined)?.force === true
        return getUsage(ctx, force)
      },
    })

    // A new or switched Go credential invalidates the short cache immediately;
    // otherwise the titlebar could show the previous account's meters for a minute.
    const controller = new AbortController()
    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({
          types: ["credential.updated", "credential.switched"],
          signal: controller.signal,
        })) {
          if (event.data?.integrationID === "opencode-go") clearUsageCache()
        }
      } catch {
        // The subscription ends when the plugin unloads; nothing to report.
      }
    })()

    return async () => {
      controller.abort()
      await registration.dispose()
    }
  },
})
