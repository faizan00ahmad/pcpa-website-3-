import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Icon } from "@/components/Icon";
import { ComplaintSuggestionForm } from "@/features/ComplaintSuggestionForm";

export const metadata: Metadata = { title: "Complaint / Suggestion" };

export default async function ComplaintPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  return (
    <PageFrame title="Complaint / Suggestion" subtitle="Complaints & Suggestions" section="complaints" current="/complaints">
      <p>
        <Link href="/leadership/secretariat#secretariat-form" className="pc-link pc-com-back">
          <Icon name="arrow" size={14} /> Back to the Secretariat form
        </Link>
      </p>
      <ComplaintSuggestionForm initial={type === "suggestion" ? "suggestion" : "complaint"} />
      <div className="pc-com-return">
        <Link href="/leadership/secretariat#secretariat-form" className="pc-btn pc-btn-outline pc-com-back">
          <Icon name="arrow" size={16} /> Back to Secretariat Form
        </Link>
      </div>
    </PageFrame>
  );
}
