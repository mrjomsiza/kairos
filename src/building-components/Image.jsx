import React from "react";
import "./Image.css";

export default function Image({
  id,
  src = "",
  alt = "",
  styles = {},
  className = "",
  stack,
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
    "--img-width": width,
    "--img-height": height,
    "--img-radius": radius,
    "--img-objectFit": objectFit,
    "--img-opacity": opacity,
    "--img-border": border,
    "--img-shadow": shadow,
    "--img-background": background,

    "--img-position": stack ? "absolute" : "relative",
    "--img-left": stack?.x ?? "auto",
    "--img-top": stack?.y ?? "auto",
    "--img-z": stack?.z ?? "auto",
    "--img-pointer": stack?.pointerEvents ?? "auto",

    "--img-maxWidth": "100%",

    "--img-hoverLift": "-1px",
    "--img-hoverShadow": "0 10px 25px rgba(124, 92, 255, 0.16)",
    "--img-hoverBorder": "var(--img-border)",

    "--img-height-sm": "clamp(160px, 40vw, var(--img-height))",
    "--img-radius-sm": "clamp(12px, 3vw, var(--img-radius))",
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