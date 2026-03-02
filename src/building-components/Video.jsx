import React from "react";
import "./Video.css";

export default function Video({
  id,
  mode = "embed",
  src = "",
  poster = "",
  controls = true,
  autoPlay = false,
  muted = true,
  loop = false,
  title = "Video",
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    height = "240px",
    radius = "18px",
    border = "1px solid rgba(255,255,255,0.18)",
    background = "rgba(255,255,255,0.06)",
    shadow = "none",
    opacity = 1,
  } = styles;

  const wrapStyle = {
    "--video-width": width,
    "--video-height": height,
    "--video-radius": radius,
    "--video-border": border,
    "--video-background": background,
    "--video-shadow": shadow,
    "--video-opacity": opacity,

    "--video-position": stack ? "absolute" : "relative",
    "--video-left": stack?.x ?? "auto",
    "--video-top": stack?.y ?? "auto",
    "--video-z": stack?.z ?? "auto",
    "--video-pointer": stack?.pointerEvents ?? "auto",

    "--video-hoverLift": "-1px",
    "--video-hoverShadow": "0 10px 25px rgba(41, 182, 255, 0.16)",
    "--video-hoverOpacity": "0.98",

    "--video-height-sm": "clamp(180px, 45vw, var(--video-height))",
    "--video-radius-sm": "clamp(12px, 3vw, var(--video-radius))",
  };

  return (
    <div id={id} className={`video ${className}`} style={wrapStyle}>
      {mode === "embed" ? (
        <iframe
          className="video-embed"
          src={src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <video
          className="video-file"
          src={src}
          poster={poster}
          controls={controls}
          autoPlay={autoPlay}
          muted={muted}
          loop={loop}
        />
      )}
    </div>
  );
}