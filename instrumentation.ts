// Runs once when the server starts, before it handles requests: validate the environment so a misconfigured deploy
// fails its healthcheck immediately (contracts §3: each app validates its env with zod at startup).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { parseEnv } = await import("./lib/env");
  parseEnv(process.env);
}
