import React from "react";
import "./ProfileIndicator.css";

export default function ProfileIndicator({
  id,
  userName = "",
  isLoggedIn = false,
  onClick,
  styles = {},
  className = "",
  stack,
}) {
  const {
    padding = "8px 10px",
    radius = "999px",
    background = "rgba(255,255,255,0.10)",
    border = "1px solid rgba(255,255,255,0.22)",
    gap = "8px",
    textColor = "#ffffff",
    hoverBg = "rgba(255,255,255,0.14)",
    hoverLift = "-1px",
  } = styles;

  const label = isLoggedIn ? (userName || "Account") : "Login";

  const inlineStyle = {
    "--pi-padding": padding,
    "--pi-radius": radius,
    "--pi-background": background,
    "--pi-border": border,
    "--pi-gap": gap,
    "--pi-text": textColor,

    "--pi-hoverBg": hoverBg,
    "--pi-hoverLift": hoverLift,

    "--pi-position": stack ? "absolute" : "relative",
    "--pi-left": stack?.x ?? "auto",
    "--pi-top": stack?.y ?? "auto",
    "--pi-z": stack?.z ?? "auto",
    "--pi-pointer": stack?.pointerEvents ?? "auto",

    "--pi-padding-sm": "clamp(8px, 2.6vw, 10px) clamp(10px, 3.2vw, 12px)",
  };

  return (
    <button
      id={id}
      className={`profile-indicator ${className}`}
      style={inlineStyle}
      type="button"
      onClick={onClick}
    >
      <span className="pi-icon" aria-hidden="true">👤</span>
      <span className="pi-text">{label}</span>
    </button>
  );
}