import React from "react";
import "./Ul.css";

export default function Ul({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "0",
    margin = "0",
    gap = "8px",
    marker = "disc",
    markerPosition = "outside",
    align = "stretch",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    radius = "0px",
  } = styles;

  const inlineStyle = {
    "--ul-width": stack?.width ?? width,
    "--ul-padding": padding,
    "--ul-margin": margin,
    "--ul-gap": gap,
    "--ul-marker": marker,
    "--ul-markerPosition": markerPosition,
    "--ul-align": align,

    "--ul-background": background,
    "--ul-border": border,
    "--ul-radius": radius,

    "--ul-position": stack ? "absolute" : "relative",
    "--ul-left": stack?.x ?? "auto",
    "--ul-top": stack?.y ?? "auto",
    "--ul-z": stack?.z ?? "auto",
    "--ul-height": stack?.height ?? "auto",
    "--ul-pointer": stack?.pointerEvents ?? "auto",

    "--ul-gap-sm": "clamp(6px, 2vw, var(--ul-gap))",
    "--ul-padding-sm": "clamp(0px, 2vw, var(--ul-padding))",
  };

  return (
    <ul id={id} className={`ul ${className}`} style={inlineStyle}>
      {children}
    </ul>
  );
}