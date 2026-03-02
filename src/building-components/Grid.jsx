import React from "react";
import "./Grid.css";

export default function Grid({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    columns = 3,
    gap = "12px",
    padding = "0px",
    width = "100%",
    align = "stretch",

    minItemWidth = "220px",

    radius = "0px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  const template =
    columns === "auto"
      ? `repeat(auto-fit, minmax(${minItemWidth}, 1fr))`
      : `repeat(${Number(columns) || 1}, minmax(0, 1fr))`;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    "--grid-width": finalWidth,
    "--grid-padding": padding,
    "--grid-gap": gap,

    "--grid-template": template,
    "--grid-align": align,

    "--grid-radius": radius,
    "--grid-background": background,
    "--grid-border": border,

    "--grid-position": stack ? "absolute" : "relative",
    "--grid-left": stack?.x ?? "auto",
    "--grid-top": stack?.y ?? "auto",
    "--grid-z": stack?.z ?? "auto",
    "--grid-height": stack?.height ?? "auto",
    "--grid-pointer": stack?.pointerEvents ?? "auto",

    "--grid-hoverLift": hoverLift,
    "--grid-hoverGlow": hoverGlow,
    "--grid-hoverBorder": hoverBorder,

    "--grid-gap-sm": "clamp(10px, 2.4vw, var(--grid-gap))",
    "--grid-padding-sm": "clamp(0px, 2vw, var(--grid-padding))",
  };

  const uniqueClass = id ? `grid-${id}` : "";

  return (
    <div id={id} className={`grid ${uniqueClass} ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}