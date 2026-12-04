"use client";

import Link from "next/link";

/** Shown instead of a blank screen when a public page cannot be built. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pc-wrap pc-inner">
      <div className="pc-content">
        <h1 className="pc-h2">This page could not be shown</h1>
        <p className="pc-lead">Something went wrong on our side. Please try again in a moment.</p>
        <div className="pc-actions">
          <button type="button" className="pc-btn pc-btn-primary" onClick={reset}>
            Try again
          </button>
          <Link className="pc-btn pc-btn-outline" href="/">
            Go to the home page
          </Link>
        </div>
      </div>
    </div>
  );
}
