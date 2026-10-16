import { withZone } from "@dmitra088/nextshop-web-kit/next-config";

// The storefront is the default zone: no assetPrefix, and it serves every path no other app claims. withZone adds
// standalone output, the per-deploy deploymentId, Server Action origins from PUBLIC_URL and the workspace tracing root.
export default withZone("storefront");
