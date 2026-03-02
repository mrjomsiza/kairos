import React from "react";
import "./Divider.css";

export default function Divider({
  id,
  orientation = "horizontal",
  styles = {},
  className = "",
  stack,
}) {
  const {
    thickness = "1px",
    length = "100%",
    color = "rgba(255,255,255,0.22)",
    margin = "12px 0",
    radius = "999px",
    glow = "none",
  } = styles;

  const isH = orientation === "horizontal";

  const inlineStyle = {
    "--div-thickness": thickness,
    "--div-length": length,
    "--div-color": color,
    "--div-margin": margin,
    "--div-radius": radius,
    "--div-glow": glow,

    "--div-width": isH ? length : thickness,
    "--div-height": isH ? thickness : length,

    "--div-position": stack ? "absolute" : "relative",
    "--div-left": stack?.x ?? "auto",
    "--div-top": stack?.y ?? "auto",
    "--div-z": stack?.z ?? "auto",
    "--div-pointer": "none",

    "--div-length-sm": "min(100%, var(--div-length))",
  };

  return <div id={id} className={`divider ${className}`} style={inlineStyle} />;
}