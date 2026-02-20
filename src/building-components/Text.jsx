import React from "react";
import "./Text.css";

/**
 * Text
 * - Use as: <Text variant="h1" text="Hello" />
 * - variant: "h1" | "h2" | "h3" | "p" | "span"
 * - All visual styling comes from `styles` (simple + flexible).
 */
export default function Text({
  id,
  text = "",
  variant = "p",
  styles = {},
  className = "",
  // Optional: when used inside Stack, you can pass stack={{x,y,z}}
  stack,
}) {
  const Tag = ["h1", "h2", "h3", "p", "span"].includes(variant) ? variant : "p";

  const {
    color = "#ffffff",
    fontSize,          // optional override
    fontWeight,        // optional override
    lineHeight = "1.35",
    letterSpacing = "0px",
    align = "left",
    maxWidth = "100%",
    margin = "0",
    opacity = 1,

    // optional “glass” pill look
    background = "transparent",
    padding = "0",
    radius = "0",
    border = "0px solid transparent",
    blur = "0px",
  } = styles;

  // Simple default sizes per variant (can be overridden by fontSize)
  const defaultSize =
    Tag === "h1" ? "36px" :
    Tag === "h2" ? "28px" :
    Tag === "h3" ? "20px" :
    Tag === "span" ? "14px" :
    "16px";

  const defaultWeight =
    Tag === "h1" ? 800 :
    Tag === "h2" ? 750 :
    Tag === "h3" ? 700 :
    Tag === "span" ? 600 :
    500;

  const inlineStyle = {
    color,
    fontSize: fontSize || defaultSize,
    fontWeight: fontWeight || defaultWeight,
    lineHeight,
    letterSpacing,
    textAlign: align,
    maxWidth,
    margin,
    opacity,

    background,
    padding,
    borderRadius: radius,
    border,

    backdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
    WebkitBackdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
  };

  return (
    <Tag
      id={id}
      className={`text ${className}`}
      style={inlineStyle}
      // Pass stack through so Stack.jsx can read it if needed
      stack={stack}
    >
      {text}
    </Tag>
  );
}