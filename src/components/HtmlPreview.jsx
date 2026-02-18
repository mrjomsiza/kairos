// src/components/HtmlPreview.jsx
import React, { useMemo } from "react";

export default function HtmlPreview({ html = "", css = "" }) {
  const srcDoc = useMemo(() => {
    const safeHtml = html || "<div style='padding:16px;color:white;'>No content yet.</div>";
    const safeCss = css || "";

    return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      ${safeCss}
    </style>
  </head>
  <body>
    ${safeHtml}
  </body>
</html>
`.trim();
  }, [html, css]);

  return (
    <iframe
      title="Kairos Preview"
      style={{ width: "100%", height: "100%", border: "0", borderRadius: "24px" }}
      sandbox=""  // ✅ no scripts allowed
      srcDoc={srcDoc}
    />
  );
}
