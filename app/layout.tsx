import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

const inter = Inter({
  subsets: ["latin"], variable: "--next-font-inter"
});

export const metadata: Metadata = {
  // the home page is just my name; every other page adds its own, as "James Le Tien | Films"
  title: { default: "James Le Tien", template: "James Le Tien | %s" },
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className='scroll-smooth'
      data-scroll-behavior='smooth'
    >
      <body className={`${inter.variable} bg-ground text-ink text-[15px] antialiased leading-normal
      overflow-x-hidden`}>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
