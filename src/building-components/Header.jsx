import React from "react";
import "./Header.css";

export default function Header({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "14px 16px",
    margin = "0",
    radius = "0px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    blur = "0px",
    shadow = "none",
    align = "center",
    justify = "space-between",
    gap = "12px",
    wrap = "wrap",
    sticky = false,
    top = "0px",
    zIndex = 50,
  } = styles;

  const inlineStyle = {
    "--header-width": stack?.width ?? width,
    "--header-padding": padding,
    "--header-margin": margin,
    "--header-radius": radius,
    "--header-background": background,
    "--header-border": border,
    "--header-blur": blur,
    "--header-shadow": shadow,

    "--header-align": align,
    "--header-justify": justify,
    "--header-gap": gap,
    "--header-wrap": wrap,

    "--header-position": stack ? "absolute" : (sticky ? "sticky" : "relative"),
    "--header-top": stack ? (stack?.y ?? "auto") : (sticky ? top : "auto"),
    "--header-left": stack ? (stack?.x ?? "auto") : "auto",
    "--header-z": stack ? (stack?.z ?? zIndex) : zIndex,
    "--header-pointer": stack?.pointerEvents ?? "auto",

    "--header-padding-sm": "clamp(12px, 3.2vw, 14px) clamp(12px, 3.6vw, 16px)",
    "--header-gap-sm": "clamp(8px, 2.4vw, var(--header-gap))",
  };

  return (
    <header id={id} className={`header ${className}`} style={inlineStyle}>
      {children}
    </header>
  );
}