import React from "react";
import "./Card.css";

/**
 * Card (stackable)
 * - Simple glass card with optional header + body slot
 */
export default function Card({
  id,
  title,
  subtitle,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "16px",
    radius = "22px",
    background = "rgba(0,0,0,0.16)",
    border = "1px solid rgba(255,255,255,0.22)",
    shadow = "none",

    // hover variables
    hoverLift = "-1px",
    hoverGlow = "0 10px 25px rgba(124, 92, 255, 0.14)",
    hoverBorder = "1px solid rgba(255,255,255,0.30)",
  } = styles;

  const inlineStyle = {
    width,
    padding,
    borderRadius: radius,
    background,
    border,
    boxShadow: shadow,

    // stack support 
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",

    // css variables (unique hover behavior)
    "--hoverLift": hoverLift,
    "--hoverGlow": hoverGlow,
    "--hoverBorder": hoverBorder,
  };

  return (
    <div id={id} className={`card ${className}`} style={inlineStyle}>
      {(title || subtitle) && (
        <div className="card-head">
          {title && <h3 className="card-title">{title}</h3>}
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
      )}

      <div className="card-body">{children}</div>
    </div>
  );
}