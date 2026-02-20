import React from "react";
import "./NavigationBar.css";

/**
 * NavigationBar (stackable)
 * - links: [{ label, href }]
 * - action: { label, href } optional (like "Get Started")
 */
export default function NavigationBar({
  id,
  brand = "Brand",
  links = [
    { label: "Home", href: "#home" },
    { label: "About", href: "#about" },
    { label: "Contact", href: "#contact" },
  ],
  action, // { label, href }
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "12px 16px",
    radius = "22px",
    background = "rgba(255,255,255,0.10)",
    border = "1px solid rgba(255,255,255,0.22)",
    blur = "12px",
  } = styles;

  const inlineStyle = {
    width,
    padding,
    borderRadius: radius,
    background,
    border,
    backdropFilter: blur ? `blur(${blur})` : undefined,
    WebkitBackdropFilter: blur ? `blur(${blur})` : undefined,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z ?? 10,
    pointerEvents: stack?.pointerEvents ?? "auto",
  };

  return (
    <nav id={id} className={`nav ${className}`} style={inlineStyle}>
      <div className="nav-brand">{brand}</div>

      <div className="nav-links">
        {links.map((l, idx) => (
          <a key={idx} className="nav-link" href={l.href}>
            {l.label}
          </a>
        ))}
      </div>

      <div className="nav-actions">
        {action?.label ? (
          <a className="nav-action" href={action.href || "#"}>
            {action.label}
          </a>
        ) : null}
      </div>
    </nav>
  );
}