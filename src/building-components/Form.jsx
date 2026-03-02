import React, { useState } from "react";
import "./Form.css";

export default function Form({
  id,
  title = "Contact Us",
  subtitle = "Send us a message and we’ll get back to you.",
  fields = [
    { name: "name", label: "Name", type: "text", placeholder: "Your name", required: true },
    { name: "email", label: "Email", type: "email", placeholder: "you@email.com", required: true },
    { name: "message", label: "Message", type: "textarea", placeholder: "How can we help?", required: true },
  ],
  submitText = "Send",
  onSubmit,
  styles = {},
  className = "",
  stack,
}) {
  const [values, setValues] = useState(() => {
    const start = {};
    fields.forEach((f) => (start[f.name] = ""));
    return start;
  });

  const [status, setStatus] = useState("idle");

  const {
    width = "100%",
    radius = "24px",
    padding = "16px",
    background = "rgba(0,0,0,0.16)",
    border = "1px solid rgba(255,255,255,0.22)",
    blur = "0px",
  } = styles;

  const wrapStyle = {
    "--form-width": width,
    "--form-radius": radius,
    "--form-padding": padding,
    "--form-background": background,
    "--form-border": border,
    "--form-blur": blur,

    "--form-position": stack ? "absolute" : "relative",
    "--form-left": stack?.x ?? "auto",
    "--form-top": stack?.y ?? "auto",
    "--form-z": stack?.z ?? "auto",
    "--form-pointer": stack?.pointerEvents ?? "auto",

    "--form-hoverLift": "-1px",
    "--form-hoverShadow": "0 10px 25px rgba(124, 92, 255, 0.14)",

    "--form-headGap": "12px",
    "--form-bodyGap": "12px",
    "--form-fieldGap": "6px",

    "--form-titleSize": "18px",
    "--form-subtitleOpacity": "0.85",

    "--form-labelSize": "12px",
    "--form-labelOpacity": "0.85",
    "--form-labelTracking": "0.04em",

    "--form-inputRadius": "14px",
    "--form-inputPadY": "12px",
    "--form-inputPadX": "12px",
    "--form-inputBorder": "1px solid rgba(255,255,255,0.22)",
    "--form-inputBg": "rgba(255,255,255,0.10)",
    "--form-inputColor": "#ffffff",
    "--form-placeholder": "rgba(255,255,255,0.7)",
    "--form-focusBorder": "rgba(41, 182, 255, 0.55)",
    "--form-focusRing": "0 0 0 3px rgba(41, 182, 255, 0.18)",

    "--form-submitMarginTop": "6px",
    "--form-submitPadY": "12px",
    "--form-submitPadX": "14px",
    "--form-submitRadius": "14px",
    "--form-submitBorder": "1px solid rgba(255,255,255,0.35)",
    "--form-submitWeight": 800,
    "--form-submitBg": "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
    "--form-submitHoverLift": "-2px",
    "--form-submitHoverShadow": "0 14px 30px rgba(124, 92, 255, 0.25)",
    "--form-submitHoverOpacity": "0.96",
    "--form-disabledOpacity": "0.7",
    "--form-disabledCursor": "not-allowed",

    "--form-padding-sm": "clamp(12px, 3.2vw, var(--form-padding))",
    "--form-inputRadius-sm": "clamp(12px, 3vw, var(--form-inputRadius))",
  };

  const handleChange = (name, val) => {
    setValues((prev) => ({ ...prev, [name]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setStatus("sending");
      await onSubmit?.(values);
      setStatus("sent");
    } catch (err) {
      console.error("Form submit error:", err);
      setStatus("idle");
    }
  };

  return (
    <section id={id} className={`form ${className}`} style={wrapStyle}>
      <div className="form-head">
        <h3 className="form-title">{title}</h3>
        {subtitle ? <p className="form-subtitle">{subtitle}</p> : null}
      </div>

      <form className="form-body" onSubmit={handleSubmit}>
        {fields.map((f) => (
          <label key={f.name} className="form-field">
            <span className="form-label">
              {f.label} {f.required ? <span className="req">*</span> : null}
            </span>

            {f.type === "textarea" ? (
              <textarea
                className="form-input"
                placeholder={f.placeholder || ""}
                value={values[f.name] || ""}
                onChange={(e) => handleChange(f.name, e.target.value)}
                required={!!f.required}
                rows={4}
              />
            ) : (
              <input
                className="form-input"
                type={f.type || "text"}
                placeholder={f.placeholder || ""}
                value={values[f.name] || ""}
                onChange={(e) => handleChange(f.name, e.target.value)}
                required={!!f.required}
              />
            )}
          </label>
        ))}

        <button className="form-submit" type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : status === "sent" ? "Sent ✅" : submitText}
        </button>
      </form>
    </section>
  );
}