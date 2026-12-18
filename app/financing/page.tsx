import type { Metadata } from "next";
import {
  Bank,
  CalendarCheck,
  CheckCircle,
  ClipboardText,
  IdentificationCard,
  MapPin,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import { FinancingApplicationForm } from "../components/FinancingApplicationForm";
import { JsonLd } from "../components/JsonLd";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { SectionHeading } from "../components/SectionHeading";
import { CTASection } from "../components/CTASection";
import { site } from "../data/site";
import { breadcrumbsJsonLd } from "../data/jsonLd";

export const metadata: Metadata = {
  title: "Pay Small Small Solar Financing | Green Sunsure Energy",
  description:
    "Pay small small for your solar system: apply for financing anywhere in Nigeria and repay in monthly installments over 12–36 months, subject to approval.",
  alternates: { canonical: "/financing" },
  openGraph: {
    title: "Pay Small Small Solar Financing | Green Sunsure Energy",
    description:
      "Solar now, pay small small. Apply online with your BVN and spread the cost over 12–36 monthly installments, anywhere in Nigeria.",
    url: "https://www.greensunsurenergy.com/financing",
    type: "website",
  },
};

const steps = [
  {
    icon: ClipboardText,
    title: "1. Apply online",
    text: "Fill in the application form below with your details, your BVN, and the solar project you want. It takes a few minutes.",
  },
  {
    icon: ShieldCheck,
    title: "2. Verification",
    text: "We review your application and verify your identity and income with our finance partner. We'll call you on the number you gave us.",
  },
  {
    icon: Bank,
    title: "3. Get your offer",
    text: "If approved, you receive your financing offer in writing — the amount, tenure (12–36 months), and exact monthly payment — before you sign anything.",
  },
  {
    icon: CalendarCheck,
    title: "4. Installation & installments",
    text: "Your solar system is designed and installed, and you repay monthly over the agreed period while enjoying uninterrupted power from day one.",
  },
];

const eligibility = [
  "You are 18 years or older",
  "You have a valid BVN that matches your name and phone number",
  "You live in Nigeria — financing is available in all 36 states and the FCT",
  "You have a regular, verifiable source of income",
  "The solar system will be installed at a home or business address in Nigeria",
];

const financingFaqs = [
  {
    question: "How much can I finance, and over how long?",
    answer:
      "You can apply to finance part or all of your solar project cost and repay in monthly installments over 12, 18, 24, or 36 months. The final amount and tenure depend on the project cost and the finance partner's assessment.",
  },
  {
    question: "Is financing available outside Warri and Delta State?",
    answer:
      "Yes. Financing applications are open to customers anywhere in Nigeria — all 36 states and the FCT. Your installation address must be in Nigeria.",
  },
  {
    question: "What do I need to apply?",
    answer:
      "Your full legal name (as on your BVN), 11-digit BVN and NIN, date of birth, phone number and email, your home address, a clear photograph of yourself, details of the solar project, your repayment bank details, and two guarantors (with a clear photograph of each). Businesses also upload their CAC certificate, status report, TIN certificate, expense & sales report, 6 months' bank statement, utility bill and a valid ID; salary earners upload their employment/offer letter, 6 months' bank statement, utility bill and a valid ID. Everyone attaches the product invoice.",
  },
  {
    question: "Does applying guarantee approval?",
    answer:
      "No. Approval, the financed amount, interest/fees, and your exact monthly payment are determined by the finance partner after verification, and will be confirmed with you in writing before you sign.",
  },
  {
    question: "Can businesses and estates apply?",
    answer:
      "Yes — homes, businesses, hotels, schools, and industrial sites can all apply. Tell us your project type and estimated load in the form, or request a quote first and then apply.",
  },
  {
    question: "How is my BVN used?",
    answer:
      "Your BVN is used only to verify your identity for this financing application, with your consent, and is shared only with the finance partner assessing your application. It is stored in an access-restricted system and never published.",
  },
];

export default async function FinancingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const param = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return (
    <main id="main" className="overflow-x-clip">
      <JsonLd data={breadcrumbsJsonLd([{ name: "Home", path: "/" }, { name: "Financing", path: "/financing" }])} />
      <PageHero
        title="Pay small small. Power now."
        kicker="Solar financing"
        text="Don't let the upfront cost stop your project. Apply for financing anywhere in Nigeria and pay small small — spread the cost over 12–36 monthly installments, subject to approval."
        image="/assets/solar1-Bl0Gsz9o.jpg"
      />

      {/* How it works */}
      <section className="px-4 py-24 md:px-8 md:py-36">
        <SectionHeading eyebrow="How it works" title="From application to installation, in four steps.">
          <p>
            Apply with your BVN, get verified, review your offer in writing, then enjoy power while you pay
            small small, monthly.
          </p>
        </SectionHeading>
        <div className="mx-auto mt-14 grid max-w-7xl gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.title} delay={index * 0.05}>
                <article className="h-full rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)] transition duration-500 hover:-translate-y-1">
                  <div className="h-full rounded-[1rem] bg-white p-7 dark:bg-[var(--shell)]">
                    <Icon size={30} weight="duotone" className="text-[var(--brand-blue)]" />
                    <h2 className="mt-6 text-xl font-semibold tracking-[-0.04em] text-[var(--ink-950)]">
                      {step.title}
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--ink-600)]">{step.text}</p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Eligibility + what you need */}
      <section className="bg-[var(--surface)] px-4 py-24 text-white md:px-8 md:py-36">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-[1.25rem] bg-white/8 p-1.5 ring-1 ring-white/12">
              <div className="h-full rounded-[1rem] p-7 md:p-9">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--solar-lime)]">
                  Who can apply
                </p>
                <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
                  Open to applicants across Nigeria.
                </h2>
                <ul className="mt-8 grid gap-4">
                  {eligibility.map((item) => (
                    <li key={item} className="flex gap-3 text-base leading-7 text-white/78">
                      <CheckCircle size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-8 flex items-start gap-3 text-sm leading-6 text-white/60">
                  <MapPin size={20} weight="duotone" className="mt-0.5 shrink-0" />
                  Head office is in Warri, Delta State — financing applications are reviewed for all states
                  and the FCT.
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="h-full rounded-[1.25rem] bg-white/8 p-1.5 ring-1 ring-white/12">
              <div className="h-full rounded-[1rem] p-7 md:p-9">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--solar-lime)]">
                  What you&rsquo;ll need
                </p>
                <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
                  Have these details ready.
                </h2>
                <ul className="mt-8 grid gap-4">
                  <li className="flex gap-3 text-base leading-7 text-white/78">
                    <IdentificationCard size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                    <span>Full legal name, date of birth, and your 11-digit BVN and NIN</span>
                  </li>
                  <li className="flex gap-3 text-base leading-7 text-white/78">
                    <CheckCircle size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                    <span>Phone (WhatsApp) and email we can reach you on</span>
                  </li>
                  <li className="flex gap-3 text-base leading-7 text-white/78">
                    <CheckCircle size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                    <span>Your home address and the installation address (if different)</span>
                  </li>
                  <li className="flex gap-3 text-base leading-7 text-white/78">
                    <CheckCircle size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                    <span>
                      Business details (CAC, status report, TIN, expense &amp; sales report) or employment
                      details (employer, work email, job title, offer letter), plus monthly income
                    </span>
                  </li>
                  <li className="flex gap-3 text-base leading-7 text-white/78">
                    <Bank size={22} weight="duotone" className="mt-1 shrink-0 text-[var(--solar-lime)]" />
                    <span>
                      Project cost, preferred tenure, any down payment, repayment bank details, 6 months&rsquo;
                      bank statement, utility bill, valid ID, product invoice, clear photographs of you and
                      both guarantors, and the guarantors&rsquo; details
                    </span>
                  </li>
                </ul>
                <p className="mt-8 text-sm leading-6 text-white/60">
                  Not sure of your project cost yet? Use the{" "}
                  <a href="/solar-calculator" className="font-semibold text-white underline underline-offset-4">
                    solar calculator
                  </a>{" "}
                  or{" "}
                  <a href="/contact-us#quote" className="font-semibold text-white underline underline-offset-4">
                    request a free quote
                  </a>{" "}
                  first, then apply.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Application form */}
      <section className="px-3 py-14 sm:px-4 md:px-8 md:py-36">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <div className="sticky top-32">
              <p className="mb-5 text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-green)]">
                Apply now
              </p>
              <h2 className="max-w-3xl text-4xl font-semibold leading-[0.96] tracking-[-0.06em] text-[var(--ink-950)] md:text-6xl">
                Start your financing application.
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--ink-600)]">
                Complete the form and we&rsquo;ll review it with our finance partner. Prefer to talk first?
                Call us on{" "}
                <a href={site.phoneHref} className="font-semibold text-[var(--ink-950)] underline underline-offset-4">
                  {site.phone}
                </a>
                .
              </p>
              <p className="mt-4 flex max-w-xl items-start gap-2 text-sm leading-6 text-[var(--ink-600)]">
                <ShieldCheck size={20} weight="duotone" className="mt-0.5 shrink-0 text-[var(--brand-green)]" />
                Your BVN and bank details are stored in an access-restricted system, used only for this
                application (with your consent), and shared only with the finance partner assessing it.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <FinancingApplicationForm
              defaults={{
                full_name: param("name"),
                email: param("email"),
                phone: param("phone"),
                address_line: param("address"),
                city: param("city"),
                state: param("state"),
                system_description: param("system"),
                amount_requested_ngn: param("amount"),
                preferred_tenure_months: param("tenure"),
                down_payment_ngn: param("down"),
                store_order_id: param("from") === "store" ? param("order") : undefined,
              }}
            />
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-[var(--shell)] px-4 py-24 md:px-8 md:py-36 border-y border-[var(--line)]">
        <SectionHeading eyebrow="Financing questions" title="Before you apply.">
          <p>The essentials on amounts, tenure, eligibility, and how your BVN is used.</p>
        </SectionHeading>
        <div className="mx-auto mt-14 grid max-w-7xl gap-5 lg:grid-cols-3">
          {financingFaqs.map((item, index) => (
            <Reveal key={item.question} delay={index * 0.04}>
              <article className="h-full rounded-[1.25rem] bg-white p-1.5 ring-1 ring-[var(--line)]">
                <div className="h-full rounded-[1rem] bg-white p-7 dark:bg-[var(--shell)]">
                  <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[var(--ink-950)]">{item.question}</h2>
                  <p className="mt-5 text-base leading-7 text-[var(--ink-600)]">{item.answer}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <CTASection />
    </main>
  );
}
