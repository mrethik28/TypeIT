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
      // Public OAuth "Web application" client id from Google Cloud Console.
      // Leave empty to hide Google sign-in.
      GOOGLE_CLIENT_ID: bindings.text("816462195566-bhr5qnpqp6li2ge7jetv66250ue91l3v.apps.googleusercontent.com"),
      // Provisioned automatically by `cf deploy` on first deploy.
      DB: bindings.d1({ name: "grannytype" }),
      WORDS_LIMITER: bindings.rateLimit({ namespace: "1001", simple: { limit: 10, period: 60 } }),
      SCORES_LIMITER: bindings.rateLimit({ namespace: "1002", simple: { limit: 5, period: 60 } }),
      AUTH_LIMITER: bindings.rateLimit({ namespace: "1003", simple: { limit: 10, period: 60 } }),
    },
  },
});
