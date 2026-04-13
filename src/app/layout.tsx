import "./globals.css";
import Toaster from "@/components/ui/Toaster";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terminated.lol",
  description: "Premium Gaming Enhancements",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
