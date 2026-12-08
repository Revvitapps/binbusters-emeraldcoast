"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { brand } from "@/content/site";

/**
 * Jarrett's Jobber request form, shown inside our page.
 *
 * This does what Jobber's own "embed on your website" snippet does (work_request_embed_snippet.js),
 * in React: ask Jobber for the embed markup, take the iframe it returns and size it from the
 * height messages the form posts. Whatever the customer submits here is created as a request
 * in Jobber directly, so Jarrett never has to retype a booking. Jobber's form can't be prefilled
 * (tested 2026-12-08), so the customer types their details once, here.
 */
export function JobberForm({ onScrollTop }: { onScrollTop?: () => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [height, setHeight] = useState<string>("900px");
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let alive = true;
    const url = new URL(brand.bookingEmbedUrl);
    url.searchParams.set("source", "embedded_inline");
    const qs = new URLSearchParams(window.location.search);
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"]) {
      const v = qs.get(k);
      if (v) url.searchParams.set(k, v);
    }
    fetch(url, { headers: { Accept: "text/html" } })
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((html) => {
        const frame = new DOMParser().parseFromString(html, "text/html").querySelector("iframe");
        const s = frame?.getAttribute("src");
        if (!alive) return;
        if (s && s.startsWith("https://clienthub.getjobber.com/")) setSrc(s);
        else setState("failed");
      })
      .catch(() => alive && setState("failed"));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== "https://clienthub.getjobber.com") return;
      const d = e.data;
      if (d === "scrolltop") {
        // Jobber asks the host page to scroll up (for example to show errors or its thank-you screen).
        onScrollTop?.();
      } else if (typeof d === "string" && /^\d+(\.\d+)?px$/.test(d)) {
        setHeight(d);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onScrollTop]);

  return (
    <div className="jobber-form">
      {state !== "failed" && src && (
        <iframe
          title="Booking form"
          src={src}
          style={{ height, visibility: state === "ready" ? "visible" : "hidden" }}
          sandbox="allow-forms allow-scripts allow-same-origin allow-modals allow-popups"
          onLoad={() => setState("ready")}
        />
      )}
      {state === "loading" && <p className="jobber-form-wait muted">Loading the booking form...</p>}
      {state === "failed" && (
        <div className="warn">
          <p>The booking form didn&apos;t load here. You can open it on its own page instead.</p>
          <a className="btn" href={brand.bookingUrl} target="_blank" rel="noopener" data-event="book_click">
            Open the booking form <ExternalLink size={17} aria-hidden />
          </a>
        </div>
      )}
    </div>
  );
}
