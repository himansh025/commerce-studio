import { createSample, renderStorefront } from "@commerce-studio/renderer";

export function GET() {
  return new Response(renderStorefront(createSample()), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; img-src https://images.unsplash.com; frame-ancestors 'none'",
      "X-Robots-Tag": "noindex",
    },
  });
}
