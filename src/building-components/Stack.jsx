import React from "react";
import "./Stack.css";

/**
 * Stack (stackable)
 * - Can be placed inside another Stack using `stack={{x,y,z,...}}`
 * - Children overlap when they have `stack` prop (absolute positioning)
 * - Children without `stack` render normally (flow layout inside stack)
 */
export default function Stack({
  id,
  children,
  styles = {},
  className = "",
  stack, // ✅ makes Stack itself positionable inside another Stack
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
    // ✅ base
    width,
    height,
    padding,
    margin,
    borderRadius: radius,
    background,
    border,
    boxShadow: shadow,
    overflow,

    // ✅ stacking container for children
    position: stack ? "absolute" : "relative",

    // ✅ if it’s inside another Stack
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",

    // ✅ optional blur
    backdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
    WebkitBackdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
  };

  return (
    <section id={id} className={`stack ${className}`} style={inlineStyle}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;

        const s = child.props?.stack;

        // ✅ If child has stack positioning, wrap and position it
        if (s) {
          const itemStyle = {
            position: "absolute",
            left: s.x ?? "0px",
            top: s.y ?? "0px",
            zIndex: s.z ?? 1,
            width: s.width ?? "auto",
            height: s.height ?? "auto",
            pointerEvents: s.pointerEvents ?? "auto",
          };

          return (
            <div className="stack-item" style={itemStyle}>
              {child}
            </div>
          );
        }

        // ✅ normal flow child
        return child;
      })}
    </section>
  );
}