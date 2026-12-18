"use client";

import Script from "next/script";

/**
 * Hedwigflow chat + voice bot ("Call us" and "Chat with us" buttons,
 * bottom-right). The widget script draws its own buttons and panel.
 *
 * Embed line supplied by Hedwigflow:
 *   <script src="https://www.hedwigflow.com/chat/widget.js"
 *     data-chat="gurujal-81522937e505" data-color="#1a5468" async></script>
 *
 * next/script loads it once for the whole site after the page is
 * interactive, and forwards the data-* attributes to the <script> tag.
 * Rendered from SiteChromeBottom, so it is left out of /studio.
 *
 * GuruJal's own AI assistant, which this replaces, is kept in
 * gurujal-assistant.tsx.
 */
export function HedwigflowWidget() {
  return (
    <Script
      id="hedwigflow-widget"
      src="https://www.hedwigflow.com/chat/widget.js"
      strategy="afterInteractive"
      data-chat="gurujal-81522937e505"
      data-color="#1a5468"
    />
  );
}
