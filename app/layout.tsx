import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const title = "Olakunle Ajani — Automation Engineer";
const description =
  "Business automation for lead replies, follow-up, appointments, and customer handoffs. See the process, try a demo, and request a free intro call.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kunle-portfilo.com"),
  title,
  description,
  openGraph: {
    type: "website",
    url: "/",
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={{ backgroundColor: "#0d0d0d", colorScheme: "dark" }}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ backgroundColor: "#0d0d0d", color: "#ffffff", fontFamily: "Inter, system-ui, sans-serif" }}>{children}</body>
    </html>
  );
}
