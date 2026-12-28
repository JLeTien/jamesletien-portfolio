import { ViewTransition } from "react";

// Moving to another page fades the old one out and the new one in (the page-in and page-out rules in globals.css).
// A template, unlike the layout, is mounted afresh for each page, which is what lets the fade play.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
