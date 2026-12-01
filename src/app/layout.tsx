import type { Metadata, Viewport } from "next";
import { PwaRegistration } from "./pwa-registration";
import "./globals.css";
import { PreferencesProvider } from "@/components/stash/preferences";
import { Shell } from "@/components/stash/shell";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  title: {
    default: "Stash — your private expense workspace",
    template: "%s · Stash",
  },
  description:
    "Personal spending, shared expenses and clear balances. Your private Stash.",
  icons: { icon: "/stash-icon.svg", apple: "/stash-apple-180.png" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('stash-theme');if(!['light','dark','system'].includes(t))t='light';var d=document.documentElement;d.dataset.preference=t;d.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;d.dataset.privacy=String(localStorage.getItem('stash-privacy')==='true')}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <PreferencesProvider>
          <Shell>{children}</Shell>
        </PreferencesProvider>
        <PwaRegistration />
      </body>
    </html>
  );
}
