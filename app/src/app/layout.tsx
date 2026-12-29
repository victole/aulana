import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";
import { currentInstitute } from "@/lib/auth";

const display = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["600", "700"] });
const body = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], weight: ["400", "500", "600"] });

export async function generateMetadata(): Promise<Metadata> {
  const inst = await currentInstitute();
  return {
    title: inst ? `${inst.name} · Aulana` : "Aulana",
    description: "Aulana: alumnos, cursos, cuotas, promociones y notificaciones",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
