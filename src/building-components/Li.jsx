import React from "react";
import "./Li.css";

export default function Li({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    padding = "6px 8px",
    margin = "0",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    radius = "12px",
    color = "inherit",
    hoverBg = "rgba(255,255,255,0.06)",
    hoverBorder = "1px solid rgba(255,255,255,0.14)",
    hoverLift = "-1px",
  } = styles;

  const inlineStyle = {
    "--li-padding": padding,
    "--li-margin": margin,
    "--li-background": background,
    "--li-border": border,
    "--li-radius": radius,
    "--li-color": color,

    "--li-hoverBg": hoverBg,
    "--li-hoverBorder": hoverBorder,
    "--li-hoverLift": hoverLift,

    "--li-position": stack ? "absolute" : "relative",
    "--li-left": stack?.x ?? "auto",
    "--li-top": stack?.y ?? "auto",
    "--li-z": stack?.z ?? "auto",
    "--li-pointer": stack?.pointerEvents ?? "auto",
  };

  return (
    <li id={id} className={`li ${className}`} style={inlineStyle}>
      {children}
    </li>
  );
}