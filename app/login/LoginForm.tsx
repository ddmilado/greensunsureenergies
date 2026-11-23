"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { AuthPasswordField } from "../components/AuthPasswordField";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { useActionState, useEffect, useState } from "react";
import { loginAction, type AuthFormState } from "@/app/lib/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthFormState | undefined, FormData>(loginAction, undefined);
  // Read the post-login destination after mount (not via useSearchParams) so
  // /login stays a static page with the form in its initial HTML.
  const [next, setNext] = useState<string | undefined>(undefined);
  const [oauthError, setOauthError] = useState<string | undefined>(undefined);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNext(params.get("next") ?? undefined);
    if (params.get("error")) {
      setOauthError("We couldn't complete that sign-in. Please try again.");
    }
  }, []);
  const signupHref = next ? `/signup?next=${encodeURIComponent(next)}` : "/signup";

  return (
    <>
      <GoogleSignInButton next={next} />
      <div className="auth-divider"><span>or</span></div>
      <form action={action} className="auth-form" aria-busy={pending}>
        <input type="hidden" name="next" value={next ?? "/account"} />
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            aria-invalid={state?.errors?.email?.length ? true : undefined}
            aria-describedby={state?.errors?.email?.length ? "email-error" : undefined}
            name="email"
            type="email"
            required
            autoComplete="email"
            className="form-field mt-1.5"
            placeholder="you@example.com"
          />
          {state?.errors?.email && <p id="email-error" className="auth-field-error">{state.errors.email[0]}</p>}
        </div>
        <AuthPasswordField errors={state?.errors?.password} />
        {(state?.message ?? oauthError) && (
          <p role="alert" className="auth-message">{state?.message ?? oauthError}</p>
        )}
        <button
          disabled={pending}
          type="submit"
          className="auth-submit"
        >
          {pending ? "Signing in…" : "Sign in"}<ArrowRight size={16} aria-hidden="true" />
        </button>
        <p className="auth-switch">
          New here?{" "}
          <Link href={signupHref}>
            Create an account
          </Link>
        </p>
      </form>
    </>
  );
}
