import React from "react";
import "./Footer.css";

/**
 * Footer (stackable)
 * - columns: [{ title, links: [{ label, href }] }]
 */
export default function Footer({
  id,
  brand = "Brand",
  tagline = "Build something great.",
  columns = [
    {
      title: "Company",
      links: [
        { label: "About", href: "#about" },
        { label: "Careers", href: "#careers" },
      ],
    },
    {
      title: "Support",
      links: [
        { label: "Help Center", href: "#help" },
        { label: "Contact", href: "#contact" },
      ],
    },
  ],
  copyright = `© ${new Date().getFullYear()} Brand. All rights reserved.`,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "18px",
    radius = "24px",
    background = "rgba(0,0,0,0.18)",
    border = "1px solid rgba(255,255,255,0.18)",
  } = styles;

  const inlineStyle = {
    width,
    padding,
    borderRadius: radius,
    background,
    border,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",
  };

  return (
    <footer id={id} className={`footer ${className}`} style={inlineStyle}>
      <div className="footer-top">
        <div className="footer-brand">
          <div className="footer-brand-name">{brand}</div>
          {tagline ? <div className="footer-tagline">{tagline}</div> : null}
        </div>

        <div className="footer-columns">
          {columns.map((col, idx) => (
            <div key={idx} className="footer-col">
              <div className="footer-col-title">{col.title}</div>
              <div className="footer-col-links">
                {(col.links || []).map((l, j) => (
                  <a key={j} className="footer-link" href={l.href}>
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="footer-bottom">{copyright}</div>
    </footer>
  );
}