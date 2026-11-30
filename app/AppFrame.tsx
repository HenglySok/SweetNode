"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

function getAppSource(pathname: string) {
  const notebook = pathname.match(/^\/notebook\/([^/]+)$/);
  return notebook ? `/index.html?doc=${encodeURIComponent(notebook[1])}` : "/index.html";
}

function getAppRoute(value: unknown): string | null {
  if (typeof value !== "string") return null;

  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return null;
  }

  if (url.origin !== window.location.origin) return null;
  if (url.pathname === "/library") return "/library";
  if (url.pathname === "/settings") {
    const from = url.searchParams.get("from");
    if (from && from !== "/library" && !/^\/notebook\/[A-Za-z0-9_-]+$/.test(from)) return null;
    return from ? `/settings?from=${encodeURIComponent(from)}` : "/settings";
  }
  return /^\/notebook\/[A-Za-z0-9_-]+$/.test(url.pathname) ? url.pathname : null;
}

export default function AppFrame({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const previousPath = useRef(pathname);
  const [src] = useState(() => getAppSource(pathname));

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (pathname === "/settings") return;
    frame.current?.contentWindow?.postMessage(
      { type: "inkpad:route", path: pathname },
      window.location.origin,
    );
  }, [pathname]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      if (event.source === window && event.data?.type === "inkpad:test-fast") {
        frame.current?.contentWindow?.postMessage({ type: "inkpad:test-fast" }, event.origin);
        return;
      }

      if (event.source !== frame.current?.contentWindow || event.data?.type !== "inkpad:navigate") return;
      const path = getAppRoute(event.data.path);
      if (!path || pathname === "/settings") return;

      const currentPath = window.location.pathname + window.location.search;
      if (path !== currentPath) router.push(path);
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [pathname, router]);

  return (
    <div className="workspace-shell">
      <iframe
        ref={frame}
        className="inkpad-frame"
        src={src}
        title="SweetNotes workspace"
        allow="clipboard-read; clipboard-write; microphone"
        style={{ display: pathname === "/settings" ? "none" : "block" }}
        onLoad={() => {
          if (pathname !== "/settings") {
            frame.current?.contentWindow?.postMessage(
              { type: "inkpad:route", path: pathname },
              window.location.origin,
            );
          }
        }}
      />
      <div className="workspace-route-content">{children}</div>
    </div>
  );
}
