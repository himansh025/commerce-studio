import "./studio.css";
import type { ReactNode } from "react";

export const metadata = { title: "Commerce Studio" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
