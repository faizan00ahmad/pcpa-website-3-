import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Icon } from "@/components/Icon";
import { RequestForm } from "@/features/RequestForm";
import { complaintForm } from "@/features/forms";

export const metadata: Metadata = { title: "Submit a Complaint" };

export default function ComplaintPage() {
  return (
    <PageFrame title="Submit a Complaint" subtitle="Complaints & Suggestions" section="complaints" current="/complaints">
      <p>
        <Link href="/leadership/secretariat#secretariat-form" className="pc-link pc-com-back">
          <Icon name="arrow" size={14} /> Back to the Secretariat form
        </Link>
      </p>
      <RequestForm config={complaintForm} />
    </PageFrame>
  );
}
