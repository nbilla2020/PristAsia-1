import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardForge AI Studio",
  description: "Create premium, prompt-driven front and back business cards with exact logos and editable details.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
