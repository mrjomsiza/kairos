import React from "react";
import "./Select.css";

export default function Select({
  id,
  label = "",
  value = "",
  options = [],
  onChange,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "12px 12px",
    radius = "14px",
    border = "1px solid rgba(255,255,255,0.22)",
    background = "rgba(255,255,255,0.10)",
    color = "#ffffff",
    labelColor = "rgba(255,255,255,0.85)",
    focusBorder = "rgba(41, 182, 255, 0.55)",
    focusRing = "0 0 0 3px rgba(41, 182, 255, 0.18)",
  } = styles;

  const inlineStyle = {
    "--sel-width": stack?.width ?? width,
    "--sel-padding": padding,
    "--sel-radius": radius,
    "--sel-border": border,
    "--sel-bg": background,
    "--sel-color": color,
    "--sel-labelColor": labelColor,
    "--sel-focusBorder": focusBorder,
    "--sel-focusRing": focusRing,

    "--sel-position": stack ? "absolute" : "relative",
    "--sel-left": stack?.x ?? "auto",
    "--sel-top": stack?.y ?? "auto",
    "--sel-z": stack?.z ?? "auto",
    "--sel-pointer": stack?.pointerEvents ?? "auto",

    "--sel-padding-sm": "clamp(10px, 2.8vw, 12px) clamp(10px, 3.2vw, 12px)",
  };

  return (
    <label id={id} className={`select ${className}`} style={inlineStyle}>
      {label ? <span className="select-label">{label}</span> : null}
      <select
        className="select-input"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
      >
        {options.map((o, i) => (
          <option key={i} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}