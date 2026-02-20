import React from "react";
import "./Page.css";

/**
 * KairosPage
 * Root component for a page.
 * - Usually wraps all sections for that page.
 * - Keeps styling simple and driven by `styles`.
 */
export default function Page({
  id,
  children,
  styles = {},
  className = "",
}) {
  const {
    // layout
    maxWidth = "1100px",
    center = true,            // centers page content
    padding = "24px",
    gap = "18px",
    minHeight = "100dvh",     // full viewport by default
    align = "stretch",

    // background
    background = "transparent",
    blur = "0px",
    border = "0px solid transparent",
    radius = "0px",
    shadow = "none",
  } = styles;

  const inlineStyle = {
    minHeight,
    background,
    padding,

    // page container look (optional)
    border,
    borderRadius: radius,
    boxShadow: shadow,

    // blur if you want (default off)
    backdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
    WebkitBackdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,

    // layout
    display: "flex",
    flexDirection: "column",
    gap,
    alignItems: align,

    // sizing/centering
    width: "100%",
    maxWidth,
    margin: center ? "0 auto" : "0",
  };

  const classes = ["page", className].filter(Boolean).join(" ");

  return (
    <main id={id} className={classes} style={inlineStyle}>
      {children}
    </main>
  );
}