import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { RequestForm } from "@/features/RequestForm";
import { careerForm } from "@/features/forms";
import { getPages } from "@/lib/server/pages";

export const metadata: Metadata = { title: "Careers" };

export default async function CareersPage() {
  const { careersIntro } = await getPages();
  return (
    <PageFrame banner="crops" title="Careers" subtitle="Work with the Pakistan Crop Protection Association">
      <p className="pc-lead">{careersIntro}</p>
      <RequestForm config={careerForm} />
    </PageFrame>
  );
}
