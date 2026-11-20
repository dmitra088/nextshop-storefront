import { describe, expect, it } from "vitest";
import { parseEnv } from "../lib/env";

/** Every URL a production storefront needs, so each case below can take one away. */
const production = {
  NODE_ENV: "production",
  PUBLIC_URL: "https://d1234.cloudfront.net",
  AUTH_INTERNAL_URL: "http://auth-service:4000",
  CATALOG_INTERNAL_URL: "http://catalog-service:4000",
};

describe("parseEnv", () => {
  it("accepts a production environment", () => {
    expect(parseEnv({ ...production, GIT_SHA: "abc1234" })).toEqual({
      PUBLIC_URL: "https://d1234.cloudfront.net",
      AUTH_INTERNAL_URL: "http://auth-service:4000",
      CATALOG_INTERNAL_URL: "http://catalog-service:4000",
      GIT_SHA: "abc1234",
    });
  });

  it("requires every URL in production and reports every problem", () => {
    expect(() => parseEnv({ NODE_ENV: "production" })).toThrow(
      /PUBLIC_URL[\s\S]*AUTH_INTERNAL_URL[\s\S]*CATALOG_INTERNAL_URL/
    );
    expect(() => parseEnv({ ...production, PUBLIC_URL: "" })).toThrow(/PUBLIC_URL/);
  });

  it("requires CATALOG_INTERNAL_URL in production, with no localhost fallback", () => {
    const { NODE_ENV, PUBLIC_URL, AUTH_INTERNAL_URL } = production;
    expect(() => parseEnv({ NODE_ENV, PUBLIC_URL, AUTH_INTERNAL_URL })).toThrow(/CATALOG_INTERNAL_URL/);
    expect(() => parseEnv({ ...production, CATALOG_INTERNAL_URL: "  " })).toThrow(/CATALOG_INTERNAL_URL/);
  });

  it("rejects URLs that aren't http(s)", () => {
    expect(() => parseEnv({ ...production, PUBLIC_URL: "ftp://example.com" })).toThrow(
      /PUBLIC_URL must be an http\(s\) URL/
    );
    expect(() => parseEnv({ ...production, PUBLIC_URL: "localhost:3000" })).toThrow(/PUBLIC_URL/);
    expect(() => parseEnv({ ...production, CATALOG_INTERNAL_URL: "catalog-service:4000" })).toThrow(
      /CATALOG_INTERNAL_URL must be an http\(s\) URL/
    );
  });

  it("fills local defaults outside production", () => {
    expect(parseEnv({ NODE_ENV: "development" })).toEqual({
      PUBLIC_URL: "http://localhost:3000",
      AUTH_INTERNAL_URL: "http://localhost:4000",
      CATALOG_INTERNAL_URL: "http://localhost:4001",
      GIT_SHA: "dev",
    });
    expect(parseEnv({ NODE_ENV: "development", CATALOG_INTERNAL_URL: " " }).CATALOG_INTERNAL_URL).toBe(
      "http://localhost:4001"
    );
  });

  it("keeps a URL that is set outside production", () => {
    expect(parseEnv({ NODE_ENV: "test", CATALOG_INTERNAL_URL: "http://127.0.0.1:5001" }).CATALOG_INTERNAL_URL).toBe(
      "http://127.0.0.1:5001"
    );
  });

  it("treats a blank GIT_SHA as dev", () => {
    expect(parseEnv({ NODE_ENV: "development", GIT_SHA: "  " }).GIT_SHA).toBe("dev");
  });
});
