import React from "react";
import "./Image.css";

/**
 * Image (stackable)
 * - stack={{x,y,z,width,height}} to position inside Stack
 */
export default function Image({
  id,
  src = "",
  alt = "",
  styles = {},
  className = "",
  stack, // ✅ optional
}) {
  const {
    width = "100%",
    height = "220px",
    radius = "18px",
    objectFit = "cover",
    opacity = 1,
    border = "1px solid rgba(255,255,255,0.18)",
    shadow = "none",
    background = "rgba(255,255,255,0.06)",
  } = styles;

  const inlineStyle = {
    width,
    height,
    borderRadius: radius,
    objectFit,
    opacity,
    border,
    boxShadow: shadow,
    background,

    // ✅ stack positioning support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",
  };

  return (
    <img
      id={id}
      className={`image ${className}`}
      src={src}
      alt={alt}
      style={inlineStyle}
      loading="lazy"
      draggable={false}
    />
  );
}