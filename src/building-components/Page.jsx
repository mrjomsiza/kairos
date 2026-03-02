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

  // ✅ Variables only (no direct CSS properties here)
  const inlineStyle = {
    "--page-minHeight": minHeight,
    "--page-background": background,
    "--page-padding": padding,
    "--page-gap": gap,
    "--page-align": align,

    "--page-border": border,
    "--page-radius": radius,
    "--page-shadow": shadow,

    // blur works even when 0px (no need for conditional logic)
    "--page-blur": blur,

    // layout + sizing via vars (full CSS control in Page.css)
    "--page-display": "flex",
    "--page-flexDirection": "column",
    "--page-width": "100%",
    "--page-maxWidth": maxWidth,
    "--page-margin": center ? "0 auto" : "0",
  };

  const classes = ["page", className].filter(Boolean).join(" ");

  return (
    <main id={id} className={classes} style={inlineStyle}>
      {children}
    </main>
  );
}