import { apiFetch } from "./api";

export const PENDING_PAYMENT_KEY = "pending_payment_booking";

// Asks the backend for a signed PayHere request, then sends the browser to PayHere.
export async function startCheckout(bookingId) {
  const { checkoutUrl, fields } = await apiFetch("/payments/checkout", {
    method: "POST",
    body: { bookingId },
  });

  const form = document.createElement("form");
  form.method = "POST";
  form.action = checkoutUrl;

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value; // never edit these, the hash would fail
    form.appendChild(input);
  }

  // Remembered so the dashboard can check the result when PayHere sends us back
  sessionStorage.setItem(PENDING_PAYMENT_KEY, String(bookingId));
  document.body.appendChild(form);
  form.submit();
}