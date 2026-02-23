import React from "react";
import "./Grid.css";

/**
 * Grid
 * - Takes children and lays them out in a responsive grid.
 * - You control layout via styles (columns/gap/minItemWidth/etc).
 * - stack makes it positionable inside Stack.
 */
export default function Grid({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    columns = 3,              // number OR "auto"
    gap = "12px",
    padding = "0px",
    width = "100%",
    align = "stretch",

    // for auto layout
    minItemWidth = "220px",   // used when columns="auto"

    // optional "card" look for the grid container itself
    radius = "0px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",

    // hover variables (defaults off)
    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  // Compute grid-template-columns
  const template =
    columns === "auto"
      ? `repeat(auto-fit, minmax(${minItemWidth}, 1fr))`
      : `repeat(${Number(columns) || 1}, minmax(0, 1fr))`;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    width: finalWidth,
    padding,
    gap,

    display: "grid",
    gridTemplateColumns: template,
    alignItems: align,

    borderRadius: radius,
    background,
    border,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    height: stack?.height,
    pointerEvents: stack?.pointerEvents ?? "auto",

    // css vars for unique hover per component
    "--hoverLift": hoverLift,
    "--hoverGlow": hoverGlow,
    "--hoverBorder": hoverBorder,
  };

  const uniqueClass = id ? `grid-${id}` : "";

  return (
    <div id={id} className={`grid ${uniqueClass} ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}