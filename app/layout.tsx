import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import about from "../content/about.json";

const inter = Inter({
  subsets: ["latin"], variable: "--next-font-inter"
});

// The line search results and link previews show under the title: the first line of the About page, so it can be
// changed at /admin. A shared link shows the site's icon (opengraph-image.png and twitter-image.png, beside this file).
const description = about.intro;

export const metadata: Metadata = {
  // the home page is just my name; every other page adds its own, as "James Le Tien | Films"
  title: { default: "James Le Tien", template: "James Le Tien | %s" },
  description,
  // no title of their own here, so a shared link shows the page's title ("James Le Tien | Films")
  openGraph: { siteName: "James Le Tien", description, type: "website", locale: "en_AU" },
  twitter: { card: "summary_large_image", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // smooth scrolling only for those who haven't asked for less motion; scripts that scroll with 'auto' follow this too
      className='motion-safe:scroll-smooth'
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
