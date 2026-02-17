import React from "react";
import "./Button.css";

function cssVarsFromButtonStyles(styles = {}) {
  return {
    "--btn-bg": styles.bg,
    "--btn-bg-hover": styles.bgHover,
    "--btn-text": styles.text,
    "--btn-radius": styles.radius,
    "--btn-px": styles.px,
    "--btn-py": styles.py,
    "--btn-font-size": styles.fontSize,
    "--btn-shadow": styles.shadow,
  };
}

export default function Button({ node }) {
  const { props = {}, styles = {} } = node || {};
  const vars = cssVarsFromButtonStyles(styles);

  // If you want link-buttons too
  const isLink = Boolean(props.href);

  if (isLink) {
    return (
      <a
        className="kairos-button"
        style={vars}
        href={props.href}
        data-node-id={node.id}
        data-node-type={node.type}
      >
        {props.text || "Button"}
      </a>
    );
  }

  return (
    <button
      className="kairos-button"
      style={vars}
      type="button"
      data-node-id={node.id}
      data-node-type={node.type}
      onClick={props.onClick} // optional for editor preview
    >
      {props.text || "Button"}
    </button>
  );
}