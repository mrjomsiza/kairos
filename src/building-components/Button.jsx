import React from "react";
import "./Button.css";

export default function Button({
  id,
  text = "Button",
  onClick,
  href = "",
  styles = {},
  className = "",
  stack,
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
    "--btn-width": width,
    "--btn-padding": padding,
    "--btn-radius": radius,
    "--btn-fontSize": fontSize,
    "--btn-fontWeight": fontWeight,
    "--btn-color": color,
    "--btn-background": background,
    "--btn-border": border,
    "--btn-shadow": shadow,
    "--btn-align": align,

    "--btn-cursor": disabled ? "not-allowed" : "pointer",
    "--btn-opacity": disabled ? 0.7 : 1,
    "--btn-pointer": disabled ? "none" : (stack?.pointerEvents ?? "auto"),

    "--btn-position": stack ? "absolute" : "relative",
    "--btn-left": stack?.x ?? "auto",
    "--btn-top": stack?.y ?? "auto",
    "--btn-z": stack?.z ?? "auto",

    "--btn-hoverLift": "-2px",
    "--btn-hoverOpacity": "0.96",
    "--btn-hoverShadow": "0 14px 30px rgba(124, 92, 255, 0.28)",

    "--btn-activeLift": "0px",
    "--btn-activeOpacity": "1",

    "--btn-padding-sm": "clamp(10px, 2.8vw, 12px) clamp(12px, 3.4vw, 16px)",
    "--btn-fontSize-sm": "clamp(13px, 3.3vw, var(--btn-fontSize))",
  };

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