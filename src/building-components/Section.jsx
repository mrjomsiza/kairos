import React from "react";
import "./Section.css";

/**
 * Section (stackable)
 * - A simple layout wrapper that can hold children in row/column
 * - stack={{x,y,z,width,height}} makes it positionable inside Stack
 * - hover is controlled via CSS variables, unique per component id
 */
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
    radius = "24px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    align = "stretch",
    justify = "flex-start",
    width = "100%",
    minHeight = "auto",

    // hover (defaults = off / no noticeable change)
    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    width: finalWidth,
    minHeight,
    padding,
    borderRadius: radius,
    background,
    border,

    display: "flex",
    flexDirection: direction,
    gap,
    alignItems: align,
    justifyContent: justify,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    height: stack?.height,
    pointerEvents: stack?.pointerEvents ?? "auto",

    // css variables for unique hover per component
    "--hoverLift": hoverLift,
    "--hoverGlow": hoverGlow,
    "--hoverBorder": hoverBorder,
  };

  // ✅ unique class name per component id (prevents clashes if needed)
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