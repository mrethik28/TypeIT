import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "grannytype",
    compatibilityDate: "2026-11-01",
    entrypoint: "worker/index.ts",
    observability: { enabled: true },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      GEMINI_MODEL: bindings.text("gemini-3.5-flash-lite"),
      GEMINI_API_KEY: bindings.secret(),
      // Provisioned automatically by `cf deploy` on first deploy.
      DB: bindings.d1({ name: "grannytype" }),
      WORDS_LIMITER: bindings.rateLimit({ namespace: "1001", simple: { limit: 10, period: 60 } }),
      SCORES_LIMITER: bindings.rateLimit({ namespace: "1002", simple: { limit: 5, period: 60 } }),
    },
  },
});
