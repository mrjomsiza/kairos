import React from "react";
import "./Row.css";

/**
 * Row
 * - Horizontal layout container
 * - Stackable
 */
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
    width: finalWidth,
    padding,
    gap,
    borderRadius: radius,
    background,
    border,

    display: "flex",
    flexDirection: "row",
    alignItems: align,
    justifyContent: justify,
    flexWrap: wrap,

    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    height: stack?.height,
    pointerEvents: stack?.pointerEvents ?? "auto",

    "--hoverLift": hoverLift,
    "--hoverGlow": hoverGlow,
    "--hoverBorder": hoverBorder,
  };

  return (
    <div id={id} className={`row ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}