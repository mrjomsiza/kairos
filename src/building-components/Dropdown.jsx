import React, { useEffect, useRef, useState } from "react";
import "./Dropdown.css";

/**
 * Dropdown (was Radio)
 * - Clickable items (good for Navigation)
 * - options: [{ label, value, href, onClick }]
 * - value: optional selected value (for highlighting)
 * - onChange(value, option): optional callback (fires on select)
 * - stack supported
 *
 * NOTE: Keeping prop shape flexible, but still consistent with your “styles-driven” system.
 */
export default function Dropdown({
  id,
  label = "",
  name = "dropdown",
  value = "",
  options = [],
  onChange,
  styles = {},
  className = "",
  stack,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const {
    width = "fit-content",
    minWidth = "160px",
    padding = "10px 12px",
    radius = "14px",
    border = "1px solid rgba(255,255,255,0.22)",
    background = "rgba(255,255,255,0.10)",
    blur = "10px",

    labelColor = "rgba(255,255,255,0.85)",
    textColor = "#ffffff",
    placeholder = "Select…",

    menuRadius = "14px",
    menuBorder = "1px solid rgba(255,255,255,0.18)",
    menuBackground = "rgba(0,0,0,0.55)",
    menuShadow = "0 14px 30px rgba(0,0,0,0.28)",
    menuPadding = "8px",
    menuGap = "6px",
    menuMaxHeight = "320px",

    itemPadding = "10px 10px",
    itemRadius = "12px",
    itemHoverBg = "rgba(255,255,255,0.10)",
    itemHoverLift = "-1px",
    itemActiveBg = "rgba(41, 182, 255, 0.14)",
    itemActiveBorder = "1px solid rgba(41, 182, 255, 0.22)",

    caret = "▾",
    caretOpacity = 0.85,

    // positioning for menu
    menuTop = "calc(100% + 8px)",
    menuRight = "auto",
    menuLeft = "0px",

    // hover for button
    hoverBg = "rgba(255,255,255,0.14)",
    hoverLift = "-1px",
  } = styles;

  // close on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const selectedOption = options.find((o) => o.value === value);
  const buttonText = selectedOption?.label || placeholder;

  const inlineStyle = {
    "--dd-width": stack?.width ?? width,
    "--dd-minWidth": minWidth,
    "--dd-padding": padding,
    "--dd-radius": radius,
    "--dd-border": border,
    "--dd-bg": background,
    "--dd-blur": blur,

    "--dd-labelColor": labelColor,
    "--dd-text": textColor,
    "--dd-placeholder": placeholder,

    "--dd-menuRadius": menuRadius,
    "--dd-menuBorder": menuBorder,
    "--dd-menuBg": menuBackground,
    "--dd-menuShadow": menuShadow,
    "--dd-menuPadding": menuPadding,
    "--dd-menuGap": menuGap,
    "--dd-menuMaxHeight": menuMaxHeight,

    "--dd-itemPadding": itemPadding,
    "--dd-itemRadius": itemRadius,
    "--dd-itemHoverBg": itemHoverBg,
    "--dd-itemHoverLift": itemHoverLift,
    "--dd-itemActiveBg": itemActiveBg,
    "--dd-itemActiveBorder": itemActiveBorder,

    "--dd-caretOpacity": caretOpacity,

    "--dd-menuTop": menuTop,
    "--dd-menuLeft": menuLeft,
    "--dd-menuRight": menuRight,

    "--dd-hoverBg": hoverBg,
    "--dd-hoverLift": hoverLift,

    "--dd-position": stack ? "absolute" : "relative",
    "--dd-left": stack?.x ?? "auto",
    "--dd-top": stack?.y ?? "auto",
    "--dd-z": stack?.z ?? "auto",
    "--dd-pointer": stack?.pointerEvents ?? "auto",

    "--dd-padding-sm": "clamp(10px, 2.8vw, 12px) clamp(10px, 3.2vw, 12px)",
    "--dd-minWidth-sm": "min(100%, var(--dd-minWidth))",
  };

  const handleSelect = (opt) => {
    setOpen(false);

    // 1) onChange for stateful usage
    onChange?.(opt.value, opt);

    // 2) optional per-option click
    opt.onClick?.(opt);

    // 3) optional navigation
    if (opt.href) {
      // allows #hash navigation and normal links
      window.location.href = opt.href;
    }
  };

  return (
    <div
      id={id}
      ref={rootRef}
      className={`dropdown ${open ? "open" : ""} ${className}`}
      style={inlineStyle}
      data-name={name}
    >
      {label ? <div className="dd-label">{label}</div> : null}

      <button
        type="button"
        className="dd-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className={`dd-btn-text ${selectedOption ? "has-value" : "placeholder"}`}>
          {buttonText}
        </span>
        <span className="dd-caret" aria-hidden="true">
          {caret}
        </span>
      </button>

      {open ? (
        <div className="dd-menu" role="menu">
          {options.map((opt, i) => {
            const isActive = value && opt.value === value;
            return (
              <button
                key={opt.value ?? i}
                type="button"
                className={`dd-item ${isActive ? "active" : ""}`}
                role="menuitem"
                onClick={() => handleSelect(opt)}
              >
                <span className="dd-item-label">{opt.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}