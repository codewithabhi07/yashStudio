import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Yash Studio — Professional 2D & 3D Design Workspace",
  description: "Production-grade, professional web-based CAD and 2D/3D design application by Yash Studio. Create architectural floor plans, engineering drawings, and 3D models directly in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="h-full w-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
        {children}
      </body>
    </html>
  );
}
