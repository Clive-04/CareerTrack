"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import BrandMark from "@/components/BrandMark";
import { Closing, Footer, MatchSteps, Rise, Tour } from "@/components/LandingSections";
import ScoreRing from "@/components/ScoreRing";
import { TRACK_STAGES } from "@/lib/applicationStatus";

const LAST_STAGE = TRACK_STAGES.length - 1;
const STEP_MS = 800;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** An example application that moves from Saved to Offer, one stage at a time. */
function LiveTrack() {
  const [at, setAt] = useState(0);
  const timers = useRef<number[]>([]);

  const play = useCallback(() => {
    timers.current.splice(0).forEach(clearTimeout);
    if (reducedMotion()) {
      setAt(LAST_STAGE);
      return;
    }
    setAt(0);
    TRACK_STAGES.slice(1).forEach((_, index) => timers.current.push(window.setTimeout(setAt, (index + 1) * STEP_MS, index + 1)));
  }, []);

  useEffect(() => {
    // A hidden tab waits, so the move is seen when the page is.
    const begin = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", begin);
      // Kept with the step timers, so a Replay inside the delay cancels it.
      timers.current.push(window.setTimeout(play, reducedMotion() ? 0 : 400));
    };
    document.addEventListener("visibilitychange", begin);
    begin();
    const pending = timers.current;
    return () => {
      document.removeEventListener("visibilitychange", begin);
      pending.forEach(clearTimeout);
    };
  }, [play]);

  return (
    <div className="landing-live" style={{ "--at": at } as CSSProperties}>
      <p className="landing-live-title" aria-hidden="true">Example: one application</p>
      <div className="landing-live-track">
        <ol aria-label="Example: Spotify moves from Saved to Offer">
          {TRACK_STAGES.map((stage, index) => (
            <li key={stage} data-hit={index <= at} data-current={index === at}>
              <i aria-hidden="true" />
              <span>{stage}</span>
            </li>
          ))}
        </ol>
        <b className="landing-token" aria-hidden="true" data-won={at === LAST_STAGE}>
          {at === LAST_STAGE ? "Offer from Spotify" : "Spotify"}
        </b>
      </div>
      <button type="button" className="landing-replay" aria-label="Replay example" onClick={play}>Replay</button>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) router.replace("/dashboard");
  }, [isLoading, router, user]);

  if (user) {
    return (
      <main className="app-shell flex min-h-screen items-center justify-center p-6">
        <div role="status" className="app-loading-state">
          <span className="app-spinner" aria-hidden="true" />
          Opening your workspace…
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <a href="#landing-content" className="app-skip-link">Skip to main content</a>

      <header className="app-band landing-band-top">
        <div className="landing-wrap landing-bar">
          <Link href="/" className="landing-logo font-display" aria-label="CareerTrack home">
            <BrandMark tone="white" draw className="h-9 w-9" />
            CareerTrack
          </Link>
          <Link href="/login" className="landing-button">Sign in</Link>
        </div>
      </header>

      <main id="landing-content" tabIndex={-1} className="outline-none">
        <section className="app-band landing-band" aria-labelledby="landing-title">
          <div className="landing-wrap landing-hero">
            <div>
              <h1 id="landing-title" className="font-display">Organize your job search, in focus.</h1>
              <p className="landing-intro">One private place for your jobs, applications, resumes and interviews.</p>
              <div className="landing-actions">
                <Link href="/demo" className="landing-button" data-main>Try the demo</Link>
                <Link href="/register" className="landing-button">Create account</Link>
              </div>
              <p className="landing-note">The demo needs no account and saves nothing.</p>
            </div>
            <LiveTrack />
          </div>
        </section>

        <div className="landing-wrap">
          <Rise className="landing-cards">
            <section className="landing-sage">
              <ol className="landing-dots" aria-hidden="true">
                {TRACK_STAGES.map((stage) => <li key={stage} />)}
              </ol>
              <h2 className="font-display">Every stage, clearly tracked</h2>
              <p>Follow each application from saved to offer on one line.</p>
            </section>
            <section className="landing-cobalt">
              <span className="sr-only">Example match score:</span>
              <ScoreRing score={84} />
              <h2 className="font-display">See what your resume proves</h2>
              <p>Compare it with a job and read the match, requirement by requirement.</p>
            </section>
            <section className="landing-gold">
              <p className="landing-big" aria-hidden="true">2 weeks</p>
              <h2 className="font-display">Never miss a follow-up</h2>
              <p>Interviews and two-week reminders come first on your Overview.</p>
            </section>
          </Rise>
        </div>

        <Tour />

        <div className="landing-wrap">
          <MatchSteps />
          <Rise>
          <section className="landing-private" aria-labelledby="private-title">
            <h2 id="private-title" className="font-display">Private to your account</h2>
            <p>
              Only you can see your jobs, resumes and interviews. Resume text goes to Gemini only when you start a comparison, and you can delete your files at any time.
            </p>
          </section>
          </Rise>
        </div>
        <Closing />
      </main>
      <Footer />
    </div>
  );
}
