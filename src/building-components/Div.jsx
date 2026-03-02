import React from "react";
import "./Div.css";

export default function Div({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    maxWidth = "1100px",
    padding = "0px",
    align = "stretch",

    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",
    radius = "0px",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",

    display = "flex",
    direction = "column",
    gap = "0px",
    justify = "flex-start",
    wrap = "nowrap",

    margin = "0 auto",
    minHeight = "auto",
    height = "auto",
  } = styles;

  const finalWidth = stack?.width ?? width;

  const inlineStyle = {
    "--div-width": finalWidth,
    "--div-maxWidth": maxWidth,
    "--div-padding": padding,
    "--div-margin": margin,
    "--div-minHeight": minHeight,
    "--div-height": stack?.height ?? height,

    "--div-background": background,
    "--div-border": border,
    "--div-radius": radius,

    "--div-display": display,
    "--div-direction": direction,
    "--div-align": align,
    "--div-justify": justify,
    "--div-wrap": wrap,
    "--div-gap": gap,

    "--div-position": stack ? "absolute" : "relative",
    "--div-left": stack?.x ?? "auto",
    "--div-top": stack?.y ?? "auto",
    "--div-z": stack?.z ?? "auto",
    "--div-pointer": stack?.pointerEvents ?? "auto",

    "--div-hoverLift": hoverLift,
    "--div-hoverGlow": hoverGlow,
    "--div-hoverBorder": hoverBorder,

    "--div-padding-sm": "clamp(0px, 2vw, var(--div-padding))",
    "--div-gap-sm": "clamp(0px, 2vw, var(--div-gap))",
  };

  return (
    <div id={id} className={`div ${className}`} style={inlineStyle}>
      {children}
    </div>
  );
}