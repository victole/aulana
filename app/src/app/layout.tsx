import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";
import { currentInstitute } from "@/lib/auth";
import { getLocale, getT } from "@/lib/i18n";

const display = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["600", "700"] });
const body = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], weight: ["400", "500", "600"] });

export async function generateMetadata(): Promise<Metadata> {
  const [inst, t] = await Promise.all([currentInstitute(), getT()]);
  return { title: inst ? `${inst.name} · Aulana` : "Aulana", description: t.landing.metaDescription };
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
