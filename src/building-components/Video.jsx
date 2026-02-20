import React from "react";
import "./Video.css";

/**
 * Video (stackable)
 * - Supports iframe (YouTube/Vimeo) OR HTML5 <video>
 * - stack={{x,y,z,width,height}} to position inside Stack
 */
export default function Video({
  id,
  mode = "embed", // "embed" | "file"
  src = "",       // embed url OR file url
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
    width,
    height,
    borderRadius: radius,
    border,
    background,
    boxShadow: shadow,
    overflow: "hidden",
    opacity,

    // stack support
    position: stack ? "absolute" : undefined,
    left: stack?.x,
    top: stack?.y,
    zIndex: stack?.z,
    pointerEvents: stack?.pointerEvents ?? "auto",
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