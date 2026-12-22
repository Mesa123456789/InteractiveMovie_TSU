import type { Metadata, Viewport } from "next";
import "@fontsource-variable/noto-sans-thai";
import "@fontsource/noto-sans-sc/400.css";
import "@fontsource/noto-sans-sc/500.css";
import "@fontsource/noto-sans-sc/600.css";
import "@fontsource/noto-sans-sc/700.css";
import { Inter, Kanit, Mitr, Prompt } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import "./globals.css";

// Figma "01 Design System": display/h1 = Mitr (Dimsum later), text = Prompt, pinyin = Inter, zh = Noto Sans SC.
const prompt = Prompt({ subsets: ["thai", "latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-prompt", display: "swap" });
const mitr = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500", "600"], variable: "--font-mitr", display: "swap" });
const kanit = Kanit({ subsets: ["thai", "latin"], weight: ["400", "500"], variable: "--font-kanit", display: "swap", preload: false });
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "ร่วมค้นพบไปกับหมวย",
  description: "จากรสชาติที่คิดถึงบ้าน สู่การเปิดใจให้โลกใหม่",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#080B0A" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th" data-scroll-behavior="smooth" className={`${prompt.variable} ${mitr.variable} ${inter.variable} ${kanit.variable}`}><body><Providers>{children}</Providers></body></html>;
}
