import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

const inter = Inter({
  subsets: ["latin"], variable: "--next-font-inter"
});

export const metadata: Metadata = {
  title: "james le tien | swe",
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
