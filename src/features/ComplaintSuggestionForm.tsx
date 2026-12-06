"use client";

import { useState } from "react";
import { RequestForm } from "@/features/RequestForm";
import { complaintForm, suggestionForm } from "@/features/forms";

/** One form for both: a toggle at the top switches between a complaint and a suggestion. Each gets its own reference number. */
export function ComplaintSuggestionForm({ initial = "complaint" }: { initial?: "complaint" | "suggestion" }) {
  const [type, setType] = useState<"complaint" | "suggestion">(initial);
  const toggle = (
    <div className="pc-toggle" role="radiogroup" aria-label="What would you like to send?">
      {(["complaint", "suggestion"] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={type === t} className={`pc-toggle-btn${type === t ? " is-on" : ""}`} onClick={() => setType(t)}>
          {t === "complaint" ? "Complaint" : "Suggestion"}
        </button>
      ))}
    </div>
  );
  return <RequestForm key={type} config={type === "complaint" ? complaintForm : suggestionForm} top={toggle} />;
}
