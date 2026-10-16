import { CHECKOUT_STEPS, firstIncompleteStep, type CheckoutState } from "@dmitra088/nextshop-web-kit/commerce/checkout";

/**
 * The checkout step a sign-in returns to, 1–3, or 0 when ?next= isn't checkout. It's the step ?next= names, or an
 * earlier one the shopper hasn't completed yet; plain /checkout resumes at the first incomplete step.
 */
export function checkoutStepFor(next: string, state: CheckoutState): number {
  const path = next.split(/[?#]/)[0];
  const named = (CHECKOUT_STEPS as readonly string[]).indexOf(path);
  if (named === -1 && path !== "/checkout") return 0;
  const resumeAt = CHECKOUT_STEPS.indexOf(firstIncompleteStep(state));
  return (named === -1 ? resumeAt : Math.min(named, resumeAt)) + 1;
}
