"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { startCheckoutAction } from "@/app/lib/actions/store";
import { FINANCING_TENURES } from "@/app/lib/financing";
import { formatNGN } from "@/app/lib/format";
import { BrandSubmit } from "../components/StoreUI";
import { Bank, Lock } from "@phosphor-icons/react";

type State = { errors?: Record<string, string[]>; message?: string } | undefined;

const input =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--shell)] px-3.5 py-3 text-sm text-[var(--ink-950)] outline-none transition duration-300 focus:border-[var(--brand-green)] focus:bg-white focus:ring-2 focus:ring-[var(--ring)]";
const label =
  "text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-600)]";

function SectionTitle({ n, title, sub }: { n: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-sm font-bold text-white">
        {n}
      </span>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink-950)]">{title}</h2>
        <p className="truncate text-xs text-[var(--ink-600)]">{sub}</p>
      </div>
    </div>
  );
}

function ErrorText({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <span className="flex items-center gap-1 text-xs font-medium text-red-600">{msg}</span>;
}

export function CheckoutForm({
  defaults,
  submitLabel,
  totalKobo,
}: {
  defaults?: { full_name?: string | null; email?: string | null };
  submitLabel?: string;
  totalKobo: number;
}) {
  const [state, action] = useActionState<State, FormData>(startCheckoutAction, undefined);
  const [method, setMethod] = useState<"paystack" | "financing">("paystack");
  const [tenure, setTenure] = useState(24);
  const [downPayment, setDownPayment] = useState("");

  const err = (k: string) => state?.errors?.[k]?.[0];
  const isFinancing = method === "financing";
  const downKobo = Math.round((Number(downPayment.replace(/,/g, "")) || 0) * 100);
  const monthlyKobo = Math.max(0, totalKobo - downKobo) / tenure;

  return (
    <form action={action} className="grid gap-6">
      {/* Contact */}
      <fieldset className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1.6rem] bg-white p-6 dark:bg-[var(--shell)]">
          <legend className="sr-only">Contact details</legend>
          <SectionTitle n="1" title="Contact details" sub="How we reach you about this order" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className={label}>Full name *</span>
              <input name="full_name" required className={input} autoComplete="name" defaultValue={defaults?.full_name ?? ""} />
              <ErrorText msg={err("full_name")} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>Phone *</span>
              <input name="phone" required type="tel" inputMode="tel" className={input} autoComplete="tel" placeholder="080…" />
              <ErrorText msg={err("phone")} />
            </label>
            <label className="grid gap-1.5 sm:col-span-2">
              <span className={label}>Email *</span>
              <input name="email" type="email" required className={input} autoComplete="email" defaultValue={defaults?.email ?? ""} />
              <ErrorText msg={err("email")} />
            </label>
          </div>
        </div>
      </fieldset>

      {/* Shipping */}
      <fieldset className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1.6rem] bg-white p-6 dark:bg-[var(--shell)]">
          <legend className="sr-only">Shipping address</legend>
          <SectionTitle n="2" title="Delivery address" sub="Where should we deliver or install?" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 sm:col-span-2">
              <span className={label}>Address line 1 *</span>
              <input name="address1" required className={input} autoComplete="address-line1" placeholder="Street address" />
              <ErrorText msg={err("address1")} />
            </label>
            <label className="grid gap-1.5 sm:col-span-2">
              <span className={label}>Address line 2 (optional)</span>
              <input name="address2" className={input} autoComplete="address-line2" placeholder="Apartment, suite, landmark" />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>City *</span>
              <input name="city" required className={input} autoComplete="address-level2" />
              <ErrorText msg={err("city")} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>State *</span>
              <input name="state" required className={input} autoComplete="address-level1" placeholder="Delta" />
              <ErrorText msg={err("state")} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>Postal code (optional)</span>
              <input name="postal_code" className={input} autoComplete="postal-code" />
            </label>
          </div>
        </div>
      </fieldset>

      {/* Payment */}
      <fieldset className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1.6rem] bg-white p-6 dark:bg-[var(--shell)]">
          <legend className="sr-only">Payment</legend>
          <SectionTitle n="3" title="Payment" sub="Pay in full now, or spread the cost monthly with financing" />
          <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Payment method">
            <label
              className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl px-4 py-3.5 ring-1 transition ${
                method === "paystack"
                  ? "bg-[var(--shell)] ring-[var(--brand-green)]"
                  : "ring-[var(--line)] hover:ring-[var(--brand-green)]/50"
              }`}
            >
              <input
                type="radio"
                name="payment_method"
                value="paystack"
                checked={method === "paystack"}
                onChange={() => setMethod("paystack")}
                className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-950)]">
                  <Lock size={16} weight="duotone" className="shrink-0 text-[var(--brand-green)]" aria-hidden />
                  Pay in full — {formatNGN(totalKobo)}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[var(--ink-600)]">
                  Card, bank transfer or USSD, handled securely by Paystack.
                </span>
              </span>
            </label>
            <label
              className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl px-4 py-3.5 ring-1 transition ${
                method === "financing"
                  ? "bg-[var(--shell)] ring-[var(--brand-green)]"
                  : "ring-[var(--line)] hover:ring-[var(--brand-green)]/50"
              }`}
            >
              <input
                type="radio"
                name="payment_method"
                value="financing"
                checked={method === "financing"}
                onChange={() => setMethod("financing")}
                className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-950)]">
                  <Bank size={16} weight="duotone" className="shrink-0 text-[var(--brand-green)]" aria-hidden />
                  Pay monthly — solar financing
                </span>
                <span className="mt-1 block text-xs leading-5 text-[var(--ink-600)]">
                  Spread the cost over 12–36 monthly installments, subject to approval. No payment is taken
                  now — you&rsquo;ll complete a short financing application next (BVN, guarantors and
                  documents).{" "}
                  <Link href="/financing" target="_blank" className="font-semibold text-[var(--ink-950)] underline underline-offset-4">
                    How financing works
                  </Link>
                </span>
              </span>
            </label>
          </div>

          {isFinancing && (
            <div className="mt-4 grid gap-4 rounded-xl bg-[var(--shell)] p-4 ring-1 ring-[var(--line)] sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className={label}>Repayment period *</span>
                <select
                  name="financing_tenure_months"
                  className={input}
                  value={tenure}
                  onChange={(e) => setTenure(Number(e.target.value))}
                >
                  {FINANCING_TENURES.map((t) => (
                    <option key={t} value={t}>
                      {t} months
                    </option>
                  ))}
                </select>
                <ErrorText msg={err("financing_tenure_months")} />
              </label>
              <label className="grid gap-1.5">
                <span className={label}>Down payment (₦) — optional</span>
                <input
                  name="financing_down_payment_ngn"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  className={input}
                  placeholder="0"
                  value={downPayment}
                  onChange={(e) => setDownPayment(e.target.value)}
                />
                <ErrorText msg={err("financing_down_payment_ngn")} />
              </label>
              <p className="tnum text-sm leading-6 text-[var(--ink-700)] sm:col-span-2">
                That&rsquo;s roughly{" "}
                <strong>{formatNGN(monthlyKobo)}/month</strong> over {tenure} months for the amount financed.
                Interest and fees are set by our finance partner and confirmed with you in writing before
                you sign anything — applying does not guarantee approval.
              </p>
            </div>
          )}

          {!isFinancing && (
            <div className="mt-4 flex flex-wrap gap-2">
              {["Cards", "Bank transfer", "USSD"].map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mist)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-700)] ring-1 ring-[var(--line)]"
                >
                  <Lock size={11} weight="fill" />
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </fieldset>

      {state?.message && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">{state.message}</p>
      )}

      <div className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1.6rem] bg-white px-6 py-4 dark:bg-[var(--shell)]">
          <BrandSubmit
            label={
              isFinancing
                ? "Continue to financing application"
                : (submitLabel ?? "Pay with Paystack")
            }
            pendingLabel={isFinancing ? "Preparing your application…" : "Redirecting to Paystack…"}
            fullWidth
            icon={isFinancing ? <Bank size={16} weight="bold" /> : <Lock size={16} weight="bold" />}
          />
          <p className="mt-3 text-center text-[11px] leading-4 text-[var(--ink-300)]">
            {isFinancing
              ? "No payment is taken now. You'll complete the financing application (BVN, guarantors and documents) and we'll confirm any offer in writing before installation."
              : "You'll be redirected to Paystack to complete payment, then returned here for confirmation."}
          </p>
        </div>
      </div>
    </form>
  );
}
