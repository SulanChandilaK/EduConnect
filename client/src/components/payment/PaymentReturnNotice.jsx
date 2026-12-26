import { useCallback, useEffect, useState } from "react";
import { PENDING_PAYMENT_KEY } from "../../services/paymentService";
import { getMyBookings } from "../../services/tutorService";
import { Spinner } from "../ui/Skeleton";
import { secondaryBtn, successBox } from "../ui/styles";

// PayHere does not say whether payment worked, so we ask our own backend.
export default function PaymentReturnNotice({ user, onPaid }) {
  const [bookingId] = useState(() => Number(sessionStorage.getItem(PENDING_PAYMENT_KEY)) || null);
  const [state, setState] = useState(bookingId ? "checking" : "hidden");
  const [attempt, setAttempt] = useState(0);

  const dismiss = useCallback(() => {
    sessionStorage.removeItem(PENDING_PAYMENT_KEY);
    setState("hidden");
  }, []);

  useEffect(() => {
    if (!bookingId) return;
    let stopped = false;
    setState("checking");

    async function check() {
      // The confirmation from PayHere can take a few seconds to arrive
      for (let i = 0; i < 5 && !stopped; i++) {
        try {
          const bookings = await getMyBookings(user);
          if (stopped) return;
          if (bookings.find((b) => b.id === bookingId)?.isPaid) {
            sessionStorage.removeItem(PENDING_PAYMENT_KEY);
            setState("paid");
            onPaid();
            return;
          }
        } catch {
          // try again
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      if (!stopped) setState("unconfirmed");
    }

    check();
    return () => {
      stopped = true;
    };
  }, [bookingId, attempt, user, onPaid]);

  if (state === "hidden") return null;

  if (state === "paid") {
    return <p role="status" className={`${successBox} mb-6`}>Payment successful. You can now leave a review.</p>;
  }

  return (
    <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      {state === "checking" ? (
        <p className="flex items-center gap-2"><Spinner /> Checking your payment...</p>
      ) : (
        <>
          <p>Payment not confirmed. If you cancelled or it failed, press Pay to try again. If money was taken, check again shortly.</p>
          <div className="flex gap-2">
            <button type="button" className={secondaryBtn} onClick={() => setAttempt((n) => n + 1)}>Check again</button>
            <button type="button" className={secondaryBtn} onClick={dismiss}>Dismiss</button>
          </div>
        </>
      )}
    </div>
  );
}