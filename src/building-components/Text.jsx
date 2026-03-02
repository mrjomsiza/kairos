import React from "react";
import "./Text.css";

export default function Text({
  id,
  text = "",
  variant = "p",
  styles = {},
  className = "",
  stack,
}) {
  const Tag = ["h1", "h2", "h3", "p", "span"].includes(variant) ? variant : "p";

  const {
    color = "#ffffff",
    fontSize,
    fontWeight,
    lineHeight = "1.35",
    letterSpacing = "0px",
    align = "left",
    maxWidth = "100%",
    margin = "0",
    opacity = 1,

    background = "transparent",
    padding = "0",
    radius = "0",
    border = "0px solid transparent",
    blur = "0px",

    // ✅ link behavior via styles (no new props)
    href = "",              // if provided -> clickable link wrapper
    target = "",            // "_blank" etc (optional)
    rel = "",               // "noopener noreferrer" etc (optional)

    linkColor = "",         // optional override on link
    linkHoverColor = "",    // optional hover color
    linkUnderline = "none", // "none" | "underline"
    linkHoverUnderline = "underline",
    linkHoverBg = "transparent",
    linkHoverLift = "0px",
  } = styles;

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
    "--text-color": color,
    "--text-fontSize": fontSize || defaultSize,
    "--text-fontWeight": fontWeight || defaultWeight,
    "--text-lineHeight": lineHeight,
    "--text-letterSpacing": letterSpacing,
    "--text-align": align,
    "--text-maxWidth": maxWidth,
    "--text-margin": margin,
    "--text-opacity": opacity,

    "--text-background": background,
    "--text-padding": padding,
    "--text-radius": radius,
    "--text-border": border,
    "--text-blur": blur,

    "--text-position": stack ? "absolute" : "relative",
    "--text-left": stack?.x ?? "auto",
    "--text-top": stack?.y ?? "auto",
    "--text-z": stack?.z ?? "auto",
    "--text-width": stack?.width ?? "auto",
    "--text-height": stack?.height ?? "auto",
    "--text-pointer": stack?.pointerEvents ?? "auto",

    "--text-fontSize-sm": "clamp(13px, 3.6vw, var(--text-fontSize))",
    "--text-fontSize-md": "clamp(14px, 2.2vw, var(--text-fontSize))",
    "--text-fontSize-lg": "var(--text-fontSize)",

    // link vars
    "--text-linkColor": linkColor || color,
    "--text-linkHoverColor": linkHoverColor || (linkColor || color),
    "--text-linkUnderline": linkUnderline,
    "--text-linkHoverUnderline": linkHoverUnderline,
    "--text-linkHoverBg": linkHoverBg,
    "--text-linkHoverLift": linkHoverLift,
    "--text-isLink": href ? 1 : 0,
  };

  const content = (
    <Tag
      id={id}
      className={`text ${className}`}
      style={inlineStyle}
      stack={stack}
    >
      {text}
    </Tag>
  );

  if (href) {
    return (
      <a
        className="text-link"
        href={href}
        target={target || undefined}
        rel={rel || (target === "_blank" ? "noopener noreferrer" : undefined)}
      >
        {content}
      </a>
    );
  }

  return content;
}