import React from "react";
import "./Button.css";

/**
 * Button (stackable)
 * - stack={{x,y,z,width,height}} to position inside Stack
 */
export default function Button({
  id,
  text = "Click",
  onClick,
  href = "",
  styles = {},
  className = "",
  stack, // ✅ optional
}) {
  const {
    width = "fit-content",
    padding = "12px 16px",
    radius = "14px",
    fontSize = "14px",
    fontWeight = 800,
    color = "#ffffff",
    background = "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
    border = "1px solid rgba(255,255,255,0.35)",
    shadow = "0 10px 25px rgba(124, 92, 255, 0.20)",
    align = "center",
    disabled = false,
  } = styles;

  const inlineStyle = {
    width,
    padding,
    borderRadius: radius,
    fontSize,
    fontWeight,
    color,
    background,
    border,
    boxShadow: shadow,
    textAlign: align,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.7 : 1,

    // ✅ stack positioning support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: disabled ? "none" : (stack?.pointerEvents ?? "auto"),
  };

  // If href provided, behave like a link
  if (href) {
    return (
      <a
        id={id}
        className={`button ${className}`}
        href={href}
        style={inlineStyle}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
      >
        {text}
      </a>
    );
  }

  return (
    <button
      id={id}
      className={`button ${className}`}
      style={inlineStyle}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      type="button"
    >
      {text}
    </button>
  );
}