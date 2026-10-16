"use client";

import { useActionState, useState } from "react";
import { trackOrder, type TrackState } from "@/lib/actions";

export default function TrackForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, null);
  // Controlled, so a lookup keeps what was typed (React resets uncontrolled fields after a form action) and a typo can
  // be fixed in place, as in the design.
  const [order, setOrder] = useState("");
  const [email, setEmail] = useState("");

  return (
    <>
      <form action={action} className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="track-order" className="field-label">
            Order number
          </label>
          <input
            id="track-order"
            name="order"
            value={order}
            onChange={(event) => setOrder(event.target.value)}
            required
            maxLength={32}
            autoComplete="off"
            placeholder="e.g. 1001"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="track-email" className="field-label">
            Email
          </label>
          <input
            id="track-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={320}
            autoComplete="email"
            className="input"
          />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary self-start disabled:opacity-60">
          {pending ? "Looking up…" : "Track order"}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {state?.status === "missing" && (
          <p className="bg-deal-soft text-deal rounded-md p-4 text-sm leading-[1.55]">
            We couldn&apos;t find an order with that number and email. Check both and try again.
          </p>
        )}
        {state?.status === "found" && (
          <div className="card p-5">
            <p className="label-mono">Order {state.id}</p>
            <p className="mt-2 text-[18px] font-semibold">{state.label}</p>
            <p className="text-muted text-[14px]">Placed {state.placed}</p>
            <ul className="mt-3 flex flex-col gap-1 text-[14px]">
              {state.items.map((item, i) => (
                <li key={`${i}-${item}`}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
