import { z } from "zod";

// Runtime config is server-side env read at runtime, never NEXT_PUBLIC_*, so one image runs in every environment.
// web-kit reads these URLs itself (auth/server PUBLIC_URL and AUTH_INTERNAL_URL, the catalog client
// CATALOG_INTERNAL_URL); this checks them once at startup so a broken deploy fails fast instead of on the first request
// that needs one.

const blankToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const httpUrl = (name: string) =>
  z.preprocess(blankToUndefined, z.url({ protocol: /^https?$/, error: `${name} must be an http(s) URL` }));

/** Local defaults, used only outside production (they match .env.example and web-kit's own fallbacks). */
const DEV_DEFAULTS = {
  PUBLIC_URL: "http://localhost:3000",
  AUTH_INTERNAL_URL: "http://localhost:4000",
  CATALOG_INTERNAL_URL: "http://localhost:4001",
} as const;

const schema = z.object({
  /** The gateway origin the browser sees (the site's public URL in production). */
  PUBLIC_URL: httpUrl("PUBLIC_URL"),
  /** Where server code reaches auth-service directly (the compose network in production). */
  AUTH_INTERNAL_URL: httpUrl("AUTH_INTERNAL_URL"),
  /** Where the catalog pages reach catalog-service directly (the compose network in production). */
  CATALOG_INTERNAL_URL: httpUrl("CATALOG_INTERNAL_URL"),
  /** The deployed commit, reported by /healthz. */
  GIT_SHA: z.preprocess(blankToUndefined, z.string().trim().min(1).default("dev")),
});

export type StorefrontEnv = z.infer<typeof schema>;

/**
 * Validates the zone's environment. In production every URL is required; elsewhere the local defaults fill gaps.
 * Throws one error that lists every problem.
 */
export function parseEnv(source: Record<string, string | undefined>): StorefrontEnv {
  const production = source.NODE_ENV === "production";
  const input = production
    ? source
    : {
        ...source,
        PUBLIC_URL: blankToUndefined(source.PUBLIC_URL) ?? DEV_DEFAULTS.PUBLIC_URL,
        AUTH_INTERNAL_URL: blankToUndefined(source.AUTH_INTERNAL_URL) ?? DEV_DEFAULTS.AUTH_INTERNAL_URL,
        CATALOG_INTERNAL_URL: blankToUndefined(source.CATALOG_INTERNAL_URL) ?? DEV_DEFAULTS.CATALOG_INTERNAL_URL,
      };
  const result = schema.safeParse(input);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`);
    throw new Error(`Invalid storefront environment:\n  ${problems.join("\n  ")}`);
  }
  return result.data;
}
