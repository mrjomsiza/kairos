import React, { useState } from "react";
import "./EmailSubscriptionForm.css";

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
    "--sub-width": width,
    "--sub-radius": radius,
    "--sub-padding": padding,
    "--sub-background": background,
    "--sub-border": border,
    "--sub-blur": blur,

    "--sub-position": stack ? "absolute" : "relative",
    "--sub-left": stack?.x ?? "auto",
    "--sub-top": stack?.y ?? "auto",
    "--sub-z": stack?.z ?? "auto",
    "--sub-pointer": stack?.pointerEvents ?? "auto",

    "--sub-hoverLift": "-1px",
    "--sub-hoverShadow": "0 10px 25px rgba(41, 182, 255, 0.14)",

    "--sub-headGap": "12px",
    "--sub-rowGap": "10px",

    "--sub-titleSize": "18px",
    "--sub-subtitleOpacity": "0.85",

    "--sub-inputRadius": "14px",
    "--sub-inputPadY": "12px",
    "--sub-inputPadX": "12px",
    "--sub-inputBorder": "1px solid rgba(255,255,255,0.22)",
    "--sub-inputBg": "rgba(255,255,255,0.10)",
    "--sub-inputColor": "#ffffff",
    "--sub-placeholder": "rgba(255,255,255,0.7)",
    "--sub-focusBorder": "rgba(124, 92, 255, 0.55)",
    "--sub-focusRing": "0 0 0 3px rgba(124, 92, 255, 0.18)",

    "--sub-btnPadY": "12px",
    "--sub-btnPadX": "14px",
    "--sub-btnRadius": "14px",
    "--sub-btnBorder": "1px solid rgba(255,255,255,0.35)",
    "--sub-btnWeight": 900,
    "--sub-btnBg": "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
    "--sub-btnHoverLift": "-2px",
    "--sub-btnHoverShadow": "0 14px 30px rgba(124, 92, 255, 0.22)",
    "--sub-btnHoverOpacity": "0.96",

    "--sub-disabledOpacity": "0.7",
    "--sub-disabledCursor": "not-allowed",

    "--sub-noteSize": "12px",
    "--sub-noteOpacity": "0.8",
    "--sub-noteMarginTop": "10px",

    "--sub-padding-sm": "clamp(12px, 3.2vw, var(--sub-padding))",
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