import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";
import { currentInstitute } from "@/lib/auth";
import { getLocale, getT } from "@/lib/i18n";

const display = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["600", "700"] });
const body = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], weight: ["400", "500", "600"] });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1e8" }, // --paper
    { media: "(prefers-color-scheme: dark)", color: "#15140f" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const [inst, t] = await Promise.all([currentInstitute(), getT()]);
  return {
    title: inst ? `${inst.name} · Aulana` : "Aulana",
    description: t.landing.metaDescription,
    // Each institute's subdomain shows its own logo in the tab; aulana.cloud (and institutes without a logo) show Aulana's.
    icons: inst?.logo_url
      ? { icon: inst.logo_url, ...(/\.svg$/i.test(inst.logo_url) ? {} : { apple: inst.logo_url }) } // iOS home-screen icons must be raster
      : { icon: [{ url: "/brand/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "48x48" }], apple: "/brand/apple-icon.png" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={await getLocale()} className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
