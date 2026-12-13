"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { CobaltOrbitArt, EditorialBackdrop, PineCompassArt } from "@/components/EditorialArt";
import {
  validateLogin,
  validateRegistration,
} from "@/lib/authValidation";

type AuthMode = "login" | "register";

const emptyForm = {
  email: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  lastName: "",
};

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { user, isLoading, login, register } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [slowSessionCheck, setSlowSessionCheck] = useState(false);
  const isRegistering = mode === "register";
  const confirmationStarted = form.confirmPassword.length > 0;
  const passwordsMatch = confirmationStarted && form.password === form.confirmPassword;
  const passwordIsLongEnough = form.password.length >= 12;
  const passwordHasUppercase = /[A-Z]/u.test(form.password);
  const passwordHasLowercase = /[a-z]/u.test(form.password);
  const passwordHasSpecialCharacter = /[^A-Za-z0-9\s]/u.test(form.password);

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [router, user]);

  // Show a non-blocking server wake-up note only if the background session check
  // takes longer than 2.5 seconds (e.g., Render free-tier cold start).
  useEffect(() => {
    if (!isLoading) return;
    const timer = window.setTimeout(() => setSlowSessionCheck(true), 2500);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = isRegistering
      ? validateRegistration(form)
      : validateLogin(form.email, form.password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await register(
          form.email.trim(),
          form.password,
          form.firstName.trim(),
          form.lastName.trim(),
        );
      } else {
        await login(form.email.trim(), form.password);
      }
      router.replace("/dashboard");
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to complete authentication. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // Only show loader once authenticated and redirecting; never block the form
  // on initial cold-start session checks.
  if (user) return <AuthenticationLoader />;

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#f3f0e8] lg:grid-cols-[minmax(0,5.2fr)_minmax(0,6.8fr)]">
      <AuthBrandPanel isRegistering={isRegistering} />

      <section className="relative flex items-start justify-center px-4 py-8 sm:items-center sm:px-8">
        <div className="pointer-events-none absolute inset-0 opacity-75">
          <EditorialBackdrop variant={isRegistering ? "materials" : "dashboard"} />
        </div>

        <div className="app-auth-card-enter relative z-10 w-full max-w-[28.5rem]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="app-auth-secondary !min-h-9 !px-3.5 !text-xs"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              CareerTrack home
            </Link>

            <div className="flex items-center gap-2 lg:hidden">
              <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-[#15382c] text-base font-bold text-[#f7f4ec]">
                C
              </span>
              <span className="font-display text-lg font-bold text-[#171614]">CareerTrack</span>
            </div>
          </div>

          <div className="rounded-[26px] border border-[#dfd9ca] bg-white/94 p-6 shadow-[0_24px_60px_rgb(23_22_20/0.09)] backdrop-blur-md sm:p-8">
            {/* Editorial Segmented Mode Switcher */}
            <nav
              aria-label="Account mode"
              className="mb-6 grid grid-cols-2 rounded-full border border-[#e3ddcf] bg-[#f3f0e8] p-1"
            >
              <Link
                href="/login"
                aria-current={!isRegistering ? "page" : undefined}
                className={`flex min-h-9 items-center justify-center rounded-full text-xs font-semibold transition-all duration-300 ${
                  !isRegistering
                    ? "bg-[#15382c] text-[#f7f4ec] shadow-sm"
                    : "text-[#5e5a52] hover:text-[#171614]"
                }`}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                aria-current={isRegistering ? "page" : undefined}
                className={`flex min-h-9 items-center justify-center rounded-full text-xs font-semibold transition-all duration-300 ${
                  isRegistering
                    ? "bg-[#15382c] text-[#f7f4ec] shadow-sm"
                    : "text-[#5e5a52] hover:text-[#171614]"
                }`}
              >
                Create account
              </Link>
            </nav>

            <h1 className="font-display text-[2.125rem] leading-[1.08] text-[#171614]">
              {isRegistering ? "Create your account" : "Sign in"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#5e5a52]">
              {isRegistering
                ? "Your jobs, applications, and resumes stay private to your account."
                : "Pick up your job search where you left off."}
            </p>

            {isLoading && slowSessionCheck && (
              <p role="status" className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#b7e4ca] bg-[#e8f5ee] px-3.5 py-1.5 text-xs font-semibold text-[#15382c]">
                <span className="app-spinner !h-3.5 !w-3.5" aria-hidden="true" />
                Waking up server… you can fill in your details now.
              </p>
            )}

            <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegistering && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" htmlFor="first-name">
                    <input
                      id="first-name"
                      autoComplete="given-name"
                      maxLength={100}
                      required
                      value={form.firstName}
                      onChange={(event) => setForm({ ...form, firstName: event.target.value })}
                      className="auth-input"
                    />
                  </Field>
                  <Field label="Last name" htmlFor="last-name">
                    <input
                      id="last-name"
                      autoComplete="family-name"
                      maxLength={100}
                      required
                      value={form.lastName}
                      onChange={(event) => setForm({ ...form, lastName: event.target.value })}
                      className="auth-input"
                    />
                  </Field>
                </div>
              )}

              <Field label="Email" htmlFor="email">
                <input
                  id="email"
                  autoComplete="email"
                  inputMode="email"
                  maxLength={254}
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className="auth-input"
                />
              </Field>

              <Field label="Password" htmlFor="password">
                <PasswordInput
                  id="password"
                  autoComplete={isRegistering ? "new-password" : "current-password"}
                  shown={showPassword}
                  value={form.password}
                  onChange={(password) => setForm({ ...form, password })}
                  onToggle={() => setShowPassword((current) => !current)}
                />
              </Field>

              {isRegistering && (
                <div className="rounded-2xl border border-[#e3ddcf] bg-[#faf8f3] p-3.5">
                  <p className="text-[0.8125rem] font-semibold text-[#171614]">Your password needs</p>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    <Requirement met={passwordIsLongEnough} label="At least 12 characters" />
                    <Requirement met={passwordHasUppercase} label="One uppercase letter" />
                    <Requirement met={passwordHasLowercase} label="One lowercase letter" />
                    <Requirement met={passwordHasSpecialCharacter} label="One special character" />
                  </div>
                </div>
              )}

              {isRegistering && (
                <Field label="Confirm password" htmlFor="confirm-password">
                  <div className="relative">
                    <input
                      id="confirm-password"
                      aria-describedby={confirmationStarted ? "password-confirmation-status" : undefined}
                      autoComplete="new-password"
                      maxLength={72}
                      required
                      type={showConfirmation ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                      className={`auth-input !pr-[4.75rem] ${
                        confirmationStarted
                          ? passwordsMatch
                            ? "!border-emerald-400"
                            : "!border-red-400"
                          : ""
                      }`}
                    />
                    {confirmationStarted && (
                      <span
                        aria-label={passwordsMatch ? "Passwords match" : "Passwords do not match"}
                        className={`pointer-events-none absolute right-11 top-1/2 -translate-y-1/2 ${passwordsMatch ? "text-emerald-500" : "text-red-500"}`}
                      >
                        {passwordsMatch ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                      </span>
                    )}
                    <VisibilityButton
                      shown={showConfirmation}
                      label="confirmation password"
                      onClick={() => setShowConfirmation((current) => !current)}
                    />
                  </div>
                  {confirmationStarted && (
                    <span
                      id="password-confirmation-status"
                      role="status"
                      aria-live="polite"
                      className={`block text-xs font-medium ${passwordsMatch ? "text-emerald-600" : "text-red-600"}`}
                    >
                      {passwordsMatch ? "Passwords match." : "Passwords do not match."}
                    </span>
                  )}
                </Field>
              )}

              {error && (
                <div role="alert" className="app-notice-error">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="app-auth-cta group !min-h-12 w-full"
              >
                {isSubmitting && <span className="app-spinner !border-white/30 !border-t-white" aria-hidden="true" />}
                {isSubmitting
                  ? isRegistering ? "Creating account…" : "Signing in…"
                  : isRegistering ? "Create account" : "Sign in"}
                {!isSubmitting && (
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#ece7db] pt-5 text-sm text-[#5e5a52]">
              <span>{isRegistering ? "Already have an account?" : "New to CareerTrack?"}</span>
              <Link
                href={isRegistering ? "/login" : "/register"}
                className="font-semibold text-[#15382c] underline decoration-[#15382c]/35 underline-offset-4 transition-colors hover:text-[#1e3369] hover:decoration-[#1e3369]"
              >
                {isRegistering ? "Sign in" : "Create an account"}
              </Link>
            </div>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#5e5a52]">
            <Lock size={12} aria-hidden="true" />
            Private workspace — your resumes and notes stay yours.
          </p>
        </div>
      </section>
    </main>
  );
}

/** Large screens only: Editorial Bento showcase panel in Botanical Pine. */
function AuthBrandPanel({ isRegistering }: { isRegistering: boolean }) {
  return (
    <aside
      aria-hidden="true"
      className="relative hidden flex-col justify-between overflow-hidden bg-[#15382c] p-11 text-[#f7f4ec] lg:flex"
    >
      <PineCompassArt />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(243, 201, 91, 0.22) 0%, transparent 70%)" }}
      />

      <div className="relative z-10 flex items-center gap-3">
        <span className="font-display flex h-10 w-10 items-center justify-center rounded-xl bg-[#f3c95b] text-lg font-bold text-[#171614] shadow-sm">
          C
        </span>
        <span className="font-display text-xl font-bold tracking-tight">CareerTrack</span>
      </div>

      <div className="relative z-10 my-auto max-w-md space-y-6 py-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-xs font-semibold text-[#f3c95b]">
            <Sparkles size={13} aria-hidden="true" />
            {isRegistering ? "Start your private studio" : "Welcome back to your studio"}
          </span>
          <p className="font-display mt-4 text-[2.25rem] leading-[1.1] text-white">
            {isRegistering
              ? "Every role, from first bookmark to signed offer."
              : "Every application, from saved to signed."}
          </p>
        </div>

        {/* Mini Editorial Bento preview cards */}
        <div className="grid grid-cols-12 gap-3.5">
          <div className="app-bento col-span-7 rounded-2xl border border-white/12 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-[0.6875rem] font-semibold text-[#f3c95b]">
              <span className="app-pulse-dot h-2 w-2 rounded-full bg-[#f3c95b]" />
              Tomorrow · 2:00 PM
            </div>
            <p className="font-display mt-2 text-base leading-snug text-white">
              Final technical round
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#b7d3c6]">
              <CalendarClock size={12} />
              Prep notes &amp; link ready
            </p>
          </div>

          <div className="app-bento relative col-span-5 overflow-hidden rounded-2xl bg-[#1e3369] p-4 text-white">
            <CobaltOrbitArt />
            <p className="relative text-[0.6875rem] font-semibold text-[#c3d2f7]">Resume fit</p>
            <p className="font-serif-tall relative mt-1 text-4xl leading-none text-white">88%</p>
            <p className="relative mt-1.5 text-[0.6875rem] text-[#6ee7b7]">+4 matched skills</p>
          </div>
        </div>

        <div>
          <div className="flex items-center">
            {["Saved", "Applied", "Interview", "Offer"].map((stage, index) => (
              <div key={stage} className="flex flex-1 items-center last:flex-none">
                <span className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${index < 3 ? "border-[#f3c95b] bg-[#f3c95b]" : "border-[#6ee7b7] bg-[#6ee7b7]"}`} />
                {index < 3 && <span className={`h-0.5 flex-1 ${index < 2 ? "bg-[#f3c95b]" : "bg-white/25"}`} />}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs font-medium text-[#b7d3c6]">
            <span>Saved</span><span>Applied</span><span>Interview</span><span>Offer</span>
          </div>
        </div>
      </div>

      <p className="relative z-10 text-sm text-[#b7d3c6]">
        Built for focused job searches — zero job-board noise.
      </p>
    </aside>
  );
}

function PasswordInput({
  id,
  autoComplete,
  shown,
  value,
  onChange,
  onToggle,
}: {
  id: string;
  autoComplete: string;
  shown: boolean;
  value: string;
  onChange: (value: string) => void;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        autoComplete={autoComplete}
        maxLength={72}
        required
        type={shown ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="auth-input !pr-11"
      />
      <VisibilityButton shown={shown} label="password" onClick={onToggle} />
    </div>
  );
}

function VisibilityButton({ shown, label, onClick }: { shown: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${shown ? "Hide" : "Show"} ${label}`}
      onClick={onClick}
      className="app-icon-button app-icon-button-ghost app-icon-button-compact absolute right-1.5 top-1/2 -translate-y-1/2 hover:!text-indigo-600"
    >
      {shown ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );
}

function Requirement({ met, label }: { met: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-2 text-[0.8125rem] ${met ? "text-emerald-700" : "text-slate-600"}`}>
      {met ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
      <span>{label}<span className="sr-only">{met ? " (done)" : " (not yet)"}</span></span>
    </div>
  );
}

function AuthenticationLoader() {
  return (
    <main className="app-shell flex min-h-screen items-center justify-center p-6">
      <div role="status" className="app-loading-state">
        <span className="app-spinner" aria-hidden="true" />
        Checking your session…
      </div>
    </main>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="app-field-label !mb-0">{label}</label>
      {children}
    </div>
  );
}
