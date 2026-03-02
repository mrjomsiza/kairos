import React from "react";
import "./Card.css";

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

    hoverLift = "-1px",
    hoverGlow = "0 10px 25px rgba(124, 92, 255, 0.14)",
    hoverBorder = "1px solid rgba(255,255,255,0.30)",
  } = styles;

  const inlineStyle = {
    "--card-width": width,
    "--card-padding": padding,
    "--card-radius": radius,
    "--card-background": background,
    "--card-border": border,
    "--card-shadow": shadow,

    "--card-position": stack ? "absolute" : "relative",
    "--card-left": stack?.x ?? "auto",
    "--card-top": stack?.y ?? "auto",
    "--card-z": stack?.z ?? "auto",
    "--card-pointer": stack?.pointerEvents ?? "auto",

    "--card-hoverLift": hoverLift,
    "--card-hoverGlow": hoverGlow,
    "--card-hoverBorder": hoverBorder,

    "--card-headGap": "12px",
    "--card-bodyGap": "10px",

    "--card-subtitleOpacity": "0.85",
    "--card-subtitleLineHeight": "1.35",

    "--card-padding-sm": "clamp(12px, 3.2vw, var(--card-padding))",
    "--card-radius-sm": "clamp(16px, 3vw, var(--card-radius))",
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