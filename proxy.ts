import { createZoneProxy } from "@dmitra088/nextshop-web-kit/proxy";

// Health passes, other apps' paths get a plain 404, protected paths without a session cookie go to /login?next=.
// The storefront owns no protected path itself, so in practice it lets its own pages through and refuses the rest.
export const proxy = createZoneProxy("storefront");

// Next only reads a matcher written out literally in this file. Skip build assets, the dev overlay and the favicon.
export const config = {
  matcher: ["/((?!_next/|__nextjs|favicon\\.ico).*)"],
};
