import React, { useState } from "react";
import "./Form.css";

/**
 * Form (stackable)
 * - fields: [{ name, label, type, placeholder, required }]
 * - onSubmit(data) -> you decide Firestore / email / webhook later
 * - stack={{x,y,z}} to position inside Stack
 */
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

  const [status, setStatus] = useState("idle"); // idle | sending | sent

  const {
    width = "100%",
    radius = "24px",
    padding = "16px",
    background = "rgba(0,0,0,0.16)",
    border = "1px solid rgba(255,255,255,0.22)",
    blur = "0px",
  } = styles;

  const wrapStyle = {
    width,
    borderRadius: radius,
    padding,
    background,
    border,

    backdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,
    WebkitBackdropFilter: blur !== "0px" ? `blur(${blur})` : undefined,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",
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