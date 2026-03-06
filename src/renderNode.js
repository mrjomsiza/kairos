import React from "react";

const safeStr = (x) => (typeof x === "string" ? x : "");

export function buildFullDoc({ html, css }) {
  const bodyHtml = safeStr(html);
  const cssText = safeStr(css);

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <style>
        ${cssText}
      </style>
    </head>
    <body>
      ${bodyHtml}
    </body>
  </html>`;
}

export function renderPageTree(pageDoc, _unused, options = {}) {
  const iframeRef = options?.iframeRef;
  const title = options?.title || "Kairos Preview";

  const fullHtml = buildFullDoc({
    html: pageDoc?.html || "",
    css: pageDoc?.css || "",
  });

  return (
    <iframe
      ref={iframeRef}
      title={title}
      style={{ width: "100%", height: "100%", border: "0" }}
      sandbox="allow-same-origin allow-scripts allow-forms"
      srcDoc={fullHtml}
    />
  );
}