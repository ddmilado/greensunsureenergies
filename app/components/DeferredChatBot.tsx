"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The chat widget pulls in the AI SDK. Load it after the page is interactive
// (and never on the admin/auth surfaces) so it stays out of the initial bundle.
const ChatBot = dynamic(() => import("./ChatBot").then((mod) => mod.ChatBot), {
  ssr: false,
});

const HIDDEN = ["/login", "/signup"];

export function DeferredChatBot() {
  const pathname = usePathname() ?? "/";
  const hidden = pathname.startsWith("/admin") || HIDDEN.includes(pathname);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (hidden) return;

    const idle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idle.requestIdleCallback === "function") {
      const id = idle.requestIdleCallback(() => setReady(true), { timeout: 4000 });
      return () => idle.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, [hidden]);

  if (hidden || !ready) return null;
  return <ChatBot />;
}
