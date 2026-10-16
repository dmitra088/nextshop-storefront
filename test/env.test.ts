import { describe, expect, it } from "vitest";
import { parseEnv } from "../lib/env";

describe("parseEnv", () => {
  it("accepts a production environment", () => {
    expect(
      parseEnv({
        NODE_ENV: "production",
        PUBLIC_URL: "https://d1234.cloudfront.net",
        AUTH_INTERNAL_URL: "http://auth-service:4000",
        GIT_SHA: "abc1234",
      })
    ).toEqual({
      PUBLIC_URL: "https://d1234.cloudfront.net",
      AUTH_INTERNAL_URL: "http://auth-service:4000",
      GIT_SHA: "abc1234",
    });
  });

  it("requires both URLs in production and reports every problem", () => {
    expect(() => parseEnv({ NODE_ENV: "production" })).toThrow(/PUBLIC_URL[\s\S]*AUTH_INTERNAL_URL/);
    expect(() => parseEnv({ NODE_ENV: "production", PUBLIC_URL: "", AUTH_INTERNAL_URL: "http://a:4000" })).toThrow(
      /PUBLIC_URL/
    );
  });

  it("rejects URLs that aren't http(s)", () => {
    expect(() =>
      parseEnv({ NODE_ENV: "production", PUBLIC_URL: "ftp://example.com", AUTH_INTERNAL_URL: "http://a:4000" })
    ).toThrow(/PUBLIC_URL must be an http\(s\) URL/);
    expect(() =>
      parseEnv({ NODE_ENV: "production", PUBLIC_URL: "localhost:3000", AUTH_INTERNAL_URL: "http://a:4000" })
    ).toThrow(/PUBLIC_URL/);
  });

  it("fills local defaults outside production", () => {
    expect(parseEnv({ NODE_ENV: "development" })).toEqual({
      PUBLIC_URL: "http://localhost:3000",
      AUTH_INTERNAL_URL: "http://localhost:4000",
      GIT_SHA: "dev",
    });
  });

  it("treats a blank GIT_SHA as dev", () => {
    expect(parseEnv({ NODE_ENV: "development", GIT_SHA: "  " }).GIT_SHA).toBe("dev");
  });
});
