import React, { useState } from "react";
import "./EmailSubscriptionForm.css";

/**
 * EmailSubscriptionForm (stackable)
 * - onSubmit({ email })
 * - stack={{x,y,z}} to position inside Stack
 */
export default function EmailSubscriptionForm({
  id,
  title = "Stay Updated",
  subtitle = "Get updates to your inbox.",
  placeholder = "Enter your email",
  buttonText = "Subscribe",
  onSubmit,
  styles = {},
  className = "",
  stack,
}) {
  const [email, setEmail] = useState("");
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

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      setStatus("sending");
      await onSubmit?.({ email: email.trim() });
      setStatus("sent");
      setEmail("");
    } catch (err) {
      console.error("Subscribe error:", err);
      setStatus("idle");
    }
  };

  return (
    <section id={id} className={`sub-form ${className}`} style={wrapStyle}>
      <div className="sub-head">
        <h3 className="sub-title">{title}</h3>
        {subtitle ? <p className="sub-subtitle">{subtitle}</p> : null}
      </div>

      <form className="sub-row" onSubmit={submit}>
        <input
          className="sub-input"
          type="email"
          placeholder={placeholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={status === "sending"}
        />
        <button className="sub-btn" type="submit" disabled={status === "sending"}>
          {status === "sending" ? "..." : status === "sent" ? "Done ✅" : buttonText}
        </button>
      </form>

      <p className="sub-note">
        {status === "sent" ? "You’re subscribed. Thanks!" : "No spam. Unsubscribe anytime."}
      </p>
    </section>
  );
}