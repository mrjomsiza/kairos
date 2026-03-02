// NavigationBar.jsx
import React from "react";
import "./NavigationBar.css";

export default function NavigationBar({
  id,
  children,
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

    gap = "12px",
    align = "center",
    justify = "space-between",
  } = styles;

  const inlineStyle = {
    "--nav-width": width,
    "--nav-padding": padding,
    "--nav-radius": radius,
    "--nav-background": background,
    "--nav-border": border,
    "--nav-blur": blur,

    "--nav-gap": gap,
    "--nav-align": align,
    "--nav-justify": justify,

    "--nav-position": stack ? "absolute" : "relative",
    "--nav-left": stack?.x ?? "auto",
    "--nav-top": stack?.y ?? "auto",
    "--nav-z": (stack?.z ?? 10),
    "--nav-pointer": stack?.pointerEvents ?? "auto",

    "--nav-padding-sm": "clamp(10px, 3vw, 12px) clamp(12px, 3.6vw, 16px)",
    "--nav-gap-sm": "clamp(8px, 2.4vw, var(--nav-gap))",
  };

  return (
    <nav id={id} className={`nav ${className}`} style={inlineStyle}>
      {children}
    </nav>
  );
}