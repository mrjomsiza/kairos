import React from "react";
import "./Stack.css";

export default function Stack({
  id,
  children,
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    height = "320px",
    padding = "12px",
    margin = "0",
    radius = "24px",
    background = "rgba(255,255,255,0.08)",
    border = "1px solid rgba(255,255,255,0.22)",
    blur = "0px",
    shadow = "none",
    overflow = "hidden",
  } = styles;

  const inlineStyle = {
    "--stack-width": width,
    "--stack-height": height,
    "--stack-padding": padding,
    "--stack-margin": margin,
    "--stack-radius": radius,
    "--stack-background": background,
    "--stack-border": border,
    "--stack-shadow": shadow,
    "--stack-overflow": overflow,
    "--stack-blur": blur,

    "--stack-position": stack ? "absolute" : "relative",
    "--stack-left": stack?.x ?? "auto",
    "--stack-top": stack?.y ?? "auto",
    "--stack-z": stack?.z ?? "auto",
    "--stack-pointer": stack?.pointerEvents ?? "auto",

    "--stack-hoverLift": "-1px",
    "--stack-hoverShadow": "0 10px 25px rgba(124, 92, 255, 0.16)",

    "--stack-height-sm": "clamp(240px, 60vw, var(--stack-height))",
    "--stack-radius-sm": "clamp(16px, 3.5vw, var(--stack-radius))",
    "--stack-padding-sm": "clamp(10px, 3vw, var(--stack-padding))",
  };

  return (
    <section id={id} className={`stack ${className}`} style={inlineStyle}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;

        const s = child.props?.stack;

        if (s) {
          const itemStyle = {
            "--stackitem-position": "absolute",
            "--stackitem-left": s.x ?? "0px",
            "--stackitem-top": s.y ?? "0px",
            "--stackitem-z": s.z ?? 1,
            "--stackitem-width": s.width ?? "auto",
            "--stackitem-height": s.height ?? "auto",
            "--stackitem-pointer": s.pointerEvents ?? "auto",
            "--stackitem-maxWidth": "100%",
          };

          return (
            <div className="stack-item" style={itemStyle}>
              {child}
            </div>
          );
        }

        return child;
      })}
    </section>
  );
}