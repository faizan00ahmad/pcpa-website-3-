import { applicationFile } from "@/lib/server/mail";

export const dynamic = "force-dynamic";

/** The applicant's own PDF, reached through the QR code or the link in their email. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const file = await applicationFile((await params).key);
  if (!file) return new Response("This link is not valid. Please contact the PCPA Secretariat.", { status: 404 });
  return new Response(new Uint8Array(file.content), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}
