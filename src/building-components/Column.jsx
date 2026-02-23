import React from "react";
import "./Column.css";

/**
 * Column
 * - Vertical layout container
 * - Stackable
 */
export default function Column({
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
    align = "stretch",
    justify = "flex-start",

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
    flexDirection: "column",
    alignItems: align,
    justifyContent: justify,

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
    <div id={id} className={`column ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}