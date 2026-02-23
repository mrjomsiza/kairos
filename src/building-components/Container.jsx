import React from "react";
import "./Container.css";

/**
 * Container
 * - Centers content horizontally
 * - Limits max width
 * - Stackable
 */
export default function Container({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    maxWidth = "1100px",
    padding = "0px",
    align = "stretch",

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
    maxWidth,
    padding,
    margin: "0 auto",
    borderRadius: radius,
    background,
    border,

    display: "flex",
    flexDirection: "column",
    alignItems: align,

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
    <div id={id} className={`container ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}