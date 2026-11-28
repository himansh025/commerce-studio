import { published } from "@commerce-studio/data";
import { renderStorefront } from "@commerce-studio/renderer";

export async function GET(
  _request: Request,
  context: { params: Promise<{ site: string; slug?: string[] }> },
) {
  const { site, slug } = await context.params;
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; style-src 'unsafe-inline'; img-src https://images.unsplash.com; frame-ancestors 'none'",
  };
  if ((slug?.length ?? 0) > 1)
    return new Response("Page not found", { status: 404, headers });
  const page = await published(site, slug?.[0] ?? "home");
  return page
    ? new Response(renderStorefront(page.document, { title: page.title }), {
        headers,
      })
    : new Response("Page not found", { status: 404, headers });
}
