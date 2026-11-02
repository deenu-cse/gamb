import type { Metadata, Viewport } from "next";
import { Baloo_2, Geist_Mono, Nunito } from "next/font/google";
import { Providers } from "@/components/providers";
import { ThemeScript } from "@/components/theme-script";
import "./globals.css";

const sans = Nunito({ variable: "--font-sans", subsets: ["latin"] });
const display = Baloo_2({ variable: "--font-display", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Gamb — Cricket predictions with play tokens", template: "%s · Gamb" },
  description: "Pick the winners of live cricket with play tokens. Tokens have no cash value.",
};

export const viewport: Viewport = {
  themeColor: "#150533",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets the class before hydration, so React must accept the DOM's value.
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable} dark h-full antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
