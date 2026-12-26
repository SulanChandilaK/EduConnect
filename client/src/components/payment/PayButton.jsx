import { useEffect, useState } from "react";
import { startCheckout } from "../../services/paymentService";
import { formatLKR } from "../../utils/format";
import { Spinner } from "../ui/Skeleton";
import { primaryBtn } from "../ui/styles";

export default function PayButton({ booking }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Re-enable the button if the student comes back with the browser's Back button
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function pay() {
    setBusy(true);
    setError("");
    try {
      await startCheckout(booking.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={pay} disabled={busy} className={primaryBtn}>
        {busy && <Spinner />}
        {busy ? "Opening PayHere..." : `Pay ${formatLKR(booking.hourlyRate)}`}
      </button>
      {error && <p role="alert" className="max-w-60 text-right text-xs text-red-700">{error}</p>}
    </div>
  );
}