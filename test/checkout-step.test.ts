import { describe, expect, it } from "vitest";
import type { CheckoutState } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import { checkoutStepFor } from "../lib/checkout-step";

const address = { name: "Priya Nair", line1: "41 Residency Rd", city: "Bengaluru", postcode: "560025", phone: "+91 1" };
const empty: CheckoutState = {};
const withAddress: CheckoutState = { address };
const complete: CheckoutState = { address, payment: { method: "upi" } };

describe("checkoutStepFor", () => {
  it("is 0 when ?next= isn't a checkout step", () => {
    expect(checkoutStepFor("", empty)).toBe(0);
    expect(checkoutStepFor("/account", complete)).toBe(0);
    expect(checkoutStepFor("/checkoutx", complete)).toBe(0);
    expect(checkoutStepFor("/cart", complete)).toBe(0);
  });

  it("returns the named step when everything before it is done", () => {
    expect(checkoutStepFor("/checkout/shipping", complete)).toBe(1);
    expect(checkoutStepFor("/checkout/payment", complete)).toBe(2);
    expect(checkoutStepFor("/checkout/review", complete)).toBe(3);
  });

  it("falls back to the first incomplete step", () => {
    expect(checkoutStepFor("/checkout/review", empty)).toBe(1);
    expect(checkoutStepFor("/checkout/review", withAddress)).toBe(2);
    expect(checkoutStepFor("/checkout/payment", empty)).toBe(1);
  });

  it("resumes plain /checkout where the shopper left off", () => {
    expect(checkoutStepFor("/checkout", empty)).toBe(1);
    expect(checkoutStepFor("/checkout", withAddress)).toBe(2);
    expect(checkoutStepFor("/checkout", complete)).toBe(3);
  });

  it("ignores a query string or hash on ?next=", () => {
    expect(checkoutStepFor("/checkout/payment?from=cart", complete)).toBe(2);
    expect(checkoutStepFor("/checkout#top", withAddress)).toBe(2);
  });
});
