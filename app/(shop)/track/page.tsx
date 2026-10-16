import type { Metadata } from "next";
import Breadcrumbs from "@dmitra088/nextshop-web-kit/ui/breadcrumbs";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import TrackForm from "./track-form";

export const metadata: Metadata = { title: "Track an order" };

/** The pressure valve for account-required checkout: order number + email, no sign-in. */
export default function TrackPage() {
  return (
    <div className="page pt-6 pb-10">
      <Breadcrumbs current="Track order" />
      <div className="grid gap-10 md:grid-cols-[minmax(0,480px)_minmax(0,320px)] md:gap-16">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">Track an order</h1>
          <p className="text-muted mt-2 text-sm leading-[1.65]">
            No sign-in needed. Enter your order number and the email address you checked out with.
          </p>
          <TrackForm />
        </div>
        <aside className="card text-muted min-w-0 self-start p-5 text-sm leading-[1.65]">
          <p className="text-ink font-semibold">Have an account?</p>
          <p className="mt-1">
            <ZoneLink href="/account/orders" className="text-accent hover:underline">
              Your orders
            </ZoneLink>{" "}
            shows every order with tracking, returns and receipts.
          </p>
        </aside>
      </div>
    </div>
  );
}
