// Column.jsx
import React from "react";
import "./Column.css";

export default function Column({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    gap = "12px",
    padding = "0px",
    align = "stretch",
    justify = "flex-start",

    background = "black",
    border = "1px solid rgba(255,255,255,0.0)",
    radius = "0px",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",
  } = styles;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    "--col-width": finalWidth,
    "--col-padding": padding,
    "--col-gap": gap,

    "--col-radius": radius,
    "--col-background": background,
    "--col-border": border,

    "--col-align": align,
    "--col-justify": justify,

    "--col-position": stack ? "absolute" : "relative",
    "--col-left": stack?.x ?? "auto",
    "--col-top": stack?.y ?? "auto",
    "--col-z": stack?.z ?? "auto",
    "--col-height": stack?.height ?? "auto",
    "--col-pointer": stack?.pointerEvents ?? "auto",

    "--col-hoverLift": hoverLift,
    "--col-hoverGlow": hoverGlow,
    "--col-hoverBorder": hoverBorder,

    "--col-gap-sm": "clamp(10px, 2.4vw, var(--col-gap))",
    "--col-padding-sm": "clamp(0px, 2vw, var(--col-padding))",
  };

  return (
    <div id={id} className={`column ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}