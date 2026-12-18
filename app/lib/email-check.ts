import "server-only";
import { promises as dns } from "node:dns";

// Free email sanity checks (no external API/cost):
//  1. Disposable/temporary domain blocklist.
//  2. "Did you mean" correction for mistyped popular domains
//     (gmial.com -> gmail.com, etc.).
//  3. MX/A DNS lookup — the domain exists and can receive mail.
// This proves the *domain* is real; only sending a message can prove a
// specific mailbox exists, which MX checks deliberately do not claim.

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "maildrop.cc", "guerrillamail.com", "guerrillamailblock.com",
  "grr.la", "sharklasers.com", "spam4.me", "temp-mail.org", "temp-mail.io",
  "10minutemail.com", "10minutemail.net", "throwaway.email", "yopmail.com",
  "yopmail.fr", "trashmail.com", "trashmail.de", "mailnesia.com", "mailtothis.com",
  "getnada.com", "discard.email", "discardmail.com", "inboxbear.com", "mailsac.com",
  "tempr.email", "fakeinbox.com", "fakemailgenerator.com", "mintemail.com",
  "mytemp.email", "emailondeck.com", "crazymailing.com", "temporary-email.com",
  "spamgourmet.com", "mailnull.com", "notmailinator.com", "tmpmail.net",
  "tmpmail.org", "tmail.io", "crumplemail.com", "dropmail.me", "harakirimail.com",
  "incognitomail.com", "jetable.org", "meltmail.com", "nomail.xl.cx", "objectmail.com",
  "pookmail.com", "quickinbox.com", "safetypost.de", "suremail.info", "tempail.com",
  "tempinbox.com", "tempomail.fr", "thisisnotmyrealemail.com", "upliftnow.com",
  "wetrainprins.com", "wh4f.com", "wuzupmail.net", "xemaps.com", "zehnminutenmail.de",
]);

const POPULAR_DOMAINS = [
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com",
  "protonmail.com", "proton.me", "aol.com", "live.com", "msn.com",
  "yahoo.co.uk", "googlemail.com",
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n];
}

export function emailDomainOf(email: string): string {
  const at = email.lastIndexOf("@");
  return at >= 0 ? email.slice(at + 1).toLowerCase().trim() : "";
}

export function isDisposableDomain(domain: string): boolean {
  const d = domain.toLowerCase();
  if (DISPOSABLE_DOMAINS.has(d)) return true;
  // Subdomains of a disposable provider are disposable too.
  for (const base of DISPOSABLE_DOMAINS) {
    if (d.endsWith("." + base)) return true;
  }
  return false;
}

/** Closest popular domain within edit distance, or null if domain is fine/unknown. */
export function suggestDomainCorrection(domain: string): string | null {
  const d = domain.toLowerCase();
  if (POPULAR_DOMAINS.includes(d)) return null;
  let best: string | null = null;
  let bestDist = Infinity;
  for (const candidate of POPULAR_DOMAINS) {
    const dist = levenshtein(d, candidate);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  const threshold = d.length >= 7 ? 2 : 1;
  return best !== null && bestDist <= threshold ? best : null;
}

export type EmailCheckResult =
  | { status: "valid"; message: string }
  | { status: "invalid"; message: string }
  | { status: "unknown"; message: string };

const DNS_TIMEOUT_MS = 5000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("dns-timeout")), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function domainCanReceiveMail(domain: string): Promise<boolean | "unknown"> {
  try {
    const mx = await withTimeout(dns.resolveMx(domain), DNS_TIMEOUT_MS);
    if (mx.length > 0) return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    // Timeout or transient DNS failure: don't block a real customer.
    if (code !== "ENOTFOUND" && code !== "ENODATA") return "unknown";
  }
  // No MX: some small domains receive mail via an A record only.
  try {
    const a = await withTimeout(dns.resolve4(domain), DNS_TIMEOUT_MS);
    return a.length > 0;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOTFOUND" || code === "ENODATA") return false;
    return "unknown";
  }
}

/**
 * Full free check for one already format-validated email address.
 * "invalid" = confidently bad (disposable, typo of a popular domain, or
 * domain does not exist). "unknown" = DNS inconclusive — callers should
 * fail open. "valid" = domain exists and can receive mail.
 */
export async function checkEmailAddress(email: string): Promise<EmailCheckResult> {
  const domain = emailDomainOf(email);
  if (!domain) {
    return { status: "invalid", message: "Please enter a valid email address." };
  }
  const local = email.slice(0, email.lastIndexOf("@"));

  if (isDisposableDomain(domain)) {
    return {
      status: "invalid",
      message:
        "Please use a permanent email address — disposable/temporary emails aren't accepted for financing applications.",
    };
  }

  const suggestion = suggestDomainCorrection(domain);
  if (suggestion) {
    return {
      status: "invalid",
      message: `Did you mean ${local}@${suggestion}? Please check your email address.`,
    };
  }

  const mailOk = await domainCanReceiveMail(domain);
  if (mailOk === false) {
    return {
      status: "invalid",
      message: "That email domain doesn't seem to exist. Please check the spelling of your email address.",
    };
  }
  if (mailOk === "unknown") {
    return { status: "unknown", message: "We couldn't verify your email domain right now." };
  }
  return { status: "valid", message: "This email domain looks valid." };
}
