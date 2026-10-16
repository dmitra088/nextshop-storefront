// The storefront's health path. The gateway routes /healthz here, the proxy lets it through, and the deploy workflow
// asserts the returned sha matches the commit it just shipped.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { ok: true, service: "storefront", sha: process.env.GIT_SHA || "dev" },
    { headers: { "cache-control": "no-store" } }
  );
}
