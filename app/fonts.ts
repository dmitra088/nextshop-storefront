import { Geist, Geist_Mono } from "next/font/google";

// Shared by the root layout and global-error, which renders its own document when the root layout fails.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const fontVariables = `${geistSans.variable} ${geistMono.variable}`;
