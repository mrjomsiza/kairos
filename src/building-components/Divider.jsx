import React from "react";
import "./Divider.css";

/**
 * Divider (stackable)
 * - horizontal line or vertical line
 * - stack={{x,y,z}} to position inside Stack
 */
export default function Divider({
  id,
  orientation = "horizontal", // "horizontal" | "vertical"
  styles = {},
  className = "",
  stack,
}) {
  const {
    thickness = "1px",
    length = "100%",
    color = "rgba(255,255,255,0.22)",
    margin = "12px 0",
    radius = "999px",
    glow = "none",
  } = styles;

  const isH = orientation === "horizontal";

  const inlineStyle = {
    width: isH ? length : thickness,
    height: isH ? thickness : length,
    background: color,
    borderRadius: radius,
    margin,
    boxShadow: glow,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: "none",
  };

  return <div id={id} className={`divider ${className}`} style={inlineStyle} />;
}