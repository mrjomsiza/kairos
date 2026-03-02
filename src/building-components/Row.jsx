// Row.jsx
import React from "react";
import "./Row.css";

export default function Row({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    gap = "12px",
    padding = "0px",
    align = "center",
    justify = "flex-start",
    wrap = "wrap",

    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    radius = "0px",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    "--row-width": finalWidth,
    "--row-padding": padding,
    "--row-gap": gap,

    "--row-radius": radius,
    "--row-background": background,
    "--row-border": border,

    "--row-align": align,
    "--row-justify": justify,
    "--row-wrap": wrap,

    "--row-position": stack ? "absolute" : "relative",
    "--row-left": stack?.x ?? "auto",
    "--row-top": stack?.y ?? "auto",
    "--row-z": stack?.z ?? "auto",
    "--row-height": stack?.height ?? "auto",
    "--row-pointer": stack?.pointerEvents ?? "auto",

    "--row-hoverLift": hoverLift,
    "--row-hoverGlow": hoverGlow,
    "--row-hoverBorder": hoverBorder,

    "--row-gap-sm": "clamp(10px, 2.4vw, var(--row-gap))",
    "--row-padding-sm": "clamp(0px, 2vw, var(--row-padding))",
  };

  return (
    <div id={id} className={`row ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}