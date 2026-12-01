import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { RequestForm } from "@/features/RequestForm";
import { careerForm } from "@/features/forms";

export const metadata: Metadata = { title: "Careers" };

export default function CareersPage() {
  return (
    <PageFrame banner="crops" title="Careers" subtitle="Work with the Pakistan Crop Protection Association">
      <p className="pc-lead">If you would like to be considered for a position with PCPA, send us your CV. We keep it on file and contact you when a suitable opening comes up.</p>
      <RequestForm config={careerForm} />
    </PageFrame>
  );
}
