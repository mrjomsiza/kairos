import React from "react";
import "./Section.css";

export default function Section({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    direction = "column",
    gap = "12px",
    padding = "18px",
    radius = "0px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    align = "stretch",
    justify = "flex-start",
    width = "100%",
    minHeight = "auto",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    /* Layout */
    "--section-direction": direction,
    "--section-gap": gap,
    "--section-padding": padding,
    "--section-align": align,
    "--section-justify": justify,

    /* Size */
    "--section-width": finalWidth,
    "--section-minHeight": minHeight,
    "--section-height": stack?.height ?? "auto",

    /* Visual */
    "--section-radius": radius,
    "--section-background": background,
    "--section-border": border,

    /* Stack positioning */
    "--section-position": stack ? "absolute" : "relative",
    "--section-left": stack?.x ?? "auto",
    "--section-top": stack?.y ?? "auto",
    "--section-z": stack?.z ?? "auto",
    "--section-pointer": stack?.pointerEvents ?? "auto",

    /* Hover */
    "--section-hoverLift": hoverLift,
    "--section-hoverGlow": hoverGlow,
    "--section-hoverBorder": hoverBorder,

    /* Responsive hooks */
    "--section-gap-sm": "clamp(8px, 2vw, var(--section-gap))",
    "--section-padding-sm": "clamp(12px, 3vw, var(--section-padding))",
  };

  const uniqueClass = id ? `section-${id}` : "";

  return (
    <section
      id={id}
      className={`section ${uniqueClass} ${className}`}
      style={inlineStyle}
    >
      {children}
    </section>
  );
}