import "server-only";
import { AuthUnavailableError, getSession, type AuthSession } from "@dmitra088/nextshop-web-kit/auth/server";

export const isAuthUnavailable = (error: unknown) =>
  error instanceof AuthUnavailableError || (error instanceof Error && error.name === "AuthUnavailableError");

/**
 * The validated session for the sign-in pages, which only use it to send an already signed-in shopper on to ?next=.
 * If auth-service can't be asked, they render signed out rather than failing: the forms report the outage themselves
 * when the shopper submits. A session cookie alone never counts; only auth-service's answer does.
 */
export async function sessionOrNull(): Promise<AuthSession | null> {
  try {
    return await getSession();
  } catch (error) {
    if (!isAuthUnavailable(error)) throw error;
    console.warn(`[storefront] ${(error as Error).message}; rendering the sign-in page signed out.`);
    return null;
  }
}
