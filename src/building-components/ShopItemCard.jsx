import React from "react";
import "./ShopItemCard.css";

export default function ShopItemCard({
  id,
  name = "Product Name",
  description = "Short product description goes here.",
  imageSrc = "",
  imageAlt = "Product image",
  price = "$0.00",
  compareAtPrice = "",
  badge = "",
  onAddToCart,
  href = "",
  styles = {},
  className = "",
  stack,
}) {
  const {
    width = "100%",
    padding = "14px",
    radius = "22px",
    background = "rgba(0,0,0,0.16)",
    border = "1px solid rgba(255,255,255,0.18)",
    shadow = "none",

    mediaHeight = "190px",
    mediaRadius = "18px",

    titleSize = "16px",
    descSize = "13px",
    priceSize = "16px",

    hoverLift = "-1px",
    hoverGlow = "0 10px 25px rgba(41, 182, 255, 0.14)",
    hoverBorder = "1px solid rgba(255,255,255,0.28)",

    btnBg = "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
    btnBorder = "1px solid rgba(255,255,255,0.35)",
    btnRadius = "14px",
  } = styles;

  const inlineStyle = {
    "--shop-width": stack?.width ?? width,
    "--shop-padding": padding,
    "--shop-radius": radius,
    "--shop-background": background,
    "--shop-border": border,
    "--shop-shadow": shadow,

    "--shop-mediaHeight": mediaHeight,
    "--shop-mediaRadius": mediaRadius,

    "--shop-titleSize": titleSize,
    "--shop-descSize": descSize,
    "--shop-priceSize": priceSize,

    "--shop-hoverLift": hoverLift,
    "--shop-hoverGlow": hoverGlow,
    "--shop-hoverBorder": hoverBorder,

    "--shop-btnBg": btnBg,
    "--shop-btnBorder": btnBorder,
    "--shop-btnRadius": btnRadius,

    "--shop-position": stack ? "absolute" : "relative",
    "--shop-left": stack?.x ?? "auto",
    "--shop-top": stack?.y ?? "auto",
    "--shop-z": stack?.z ?? "auto",
    "--shop-pointer": stack?.pointerEvents ?? "auto",

    "--shop-padding-sm": "clamp(12px, 3.2vw, var(--shop-padding))",
    "--shop-mediaHeight-sm": "clamp(160px, 44vw, var(--shop-mediaHeight))",
  };

  const CardWrap = href ? "a" : "div";

  return (
    <CardWrap
      id={id}
      className={`shop-card ${className}`}
      style={inlineStyle}
      href={href || undefined}
      onClick={(e) => {
        if (href) return;
        e.preventDefault?.();
      }}
    >
      {badge ? <div className="shop-badge">{badge}</div> : null}

      <div className="shop-media">
        {imageSrc ? (
          <img className="shop-img" src={imageSrc} alt={imageAlt} loading="lazy" draggable={false} />
        ) : (
          <div className="shop-img-placeholder" />
        )}
      </div>

      <div className="shop-body">
        <div className="shop-name">{name}</div>
        <div className="shop-desc">{description}</div>

        <div className="shop-priceRow">
          <div className="shop-price">{price}</div>
          {compareAtPrice ? <div className="shop-compare">{compareAtPrice}</div> : null}
        </div>

        <button
          className="shop-btn"
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onAddToCart?.();
          }}
        >
          Add to cart
        </button>
      </div>
    </CardWrap>
  );
}