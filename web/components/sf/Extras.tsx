"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import type { Site } from "@/lib/spec";
import { NewsletterForm } from "./Forms";

// Site-wide extras: chat button, back to top, popup, cookie notice and visitor tracking.
export default function Extras({ slug, site, preview }: { slug: string; site: Site; preview: boolean }) {
  const [popup, setPopup] = useState(false);
  const [consent, setConsent] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const key = `sf-${slug.split("~")[0]}`;
  useEffect(() => setConsent(preview ? null : localStorage.getItem(`${key}-cookies`) ?? ""), [key, preview]);
  useEffect(() => {
    // one thing at a time: the cookie question first, then the popup
    // never interrupt the editor's preview with a popup
    if (preview || !site.popup.on || (site.cookie.on && !consent) || sessionStorage.getItem(`${key}-popup`)) return;
    const t = setTimeout(() => setPopup(true), 4000);
    return () => clearTimeout(t);
  }, [key, preview, site.popup.on, site.cookie.on, consent]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 600);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const close = () => { setPopup(false); sessionStorage.setItem(`${key}-popup`, "1"); };
  const answer = (v: string) => { localStorage.setItem(`${key}-cookies`, v); setConsent(v); };
  const track = !preview && (!site.cookie.on || consent === "yes");
  return (
    <>
      <div className="fab">
        {site.backToTop && scrolled && <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>}
        {site.whatsapp && <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="fab-chat">WhatsApp</a>}
      </div>
      {popup && (
        <div className="popup" role="dialog" aria-modal="true" aria-label={site.popup.title || "Newsletter"} onClick={close} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div className="popup-box" data-tone="page" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="popup-x" aria-label="Close" autoFocus onClick={close}>×</button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {site.popup.image && <img src={site.popup.image} alt="" />}
            <h2>{site.popup.title || "Stay in touch"}</h2>
            {site.popup.text && <p>{site.popup.text}</p>}
            <NewsletterForm slug={slug} label={site.popup.button || "Subscribe"} />
          </div>
        </div>
      )}
      {site.cookie.on && consent === "" && (
        <div className="cookie" data-tone="inverse">
          <span>{site.cookie.text || "We use cookies to understand how our shop is used."}</span>
          <button type="button" className="sf-btn" onClick={() => answer("yes")}>Accept</button>
          <button type="button" className="sf-btn ghost" onClick={() => answer("no")}>Decline</button>
        </div>
      )}
      {track && site.gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${site.gaId}`} strategy="afterInteractive" />
          <Script id="sf-ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.gaId}');`}</Script>
        </>
      )}
      {track && site.pixelId && <Script id="sf-pixel">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${site.pixelId}');fbq('track','PageView');`}</Script>}
    </>
  );
}
