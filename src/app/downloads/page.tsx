import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { DownloadCentre } from "@/features/DownloadCentre";
import { getDocuments } from "@/lib/server/content";
import { withSizes } from "@/lib/docs";

export const metadata: Metadata = { title: "Download Centre" };

export default async function DownloadsPage() {
  const documents = await getDocuments();
  return (
    <PageFrame banner="tilling" title="Download Centre" subtitle="Forms, lists, circulars and records">
      <DownloadCentre docs={withSizes(documents)} />
    </PageFrame>
  );
}
