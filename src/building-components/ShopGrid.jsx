import React, { useEffect, useMemo, useState } from "react";
import "./ShopGrid.css";
import ShopItemCard from "./ShopItemCard";

// Firestore (assumes Firebase is initialized elsewhere)
import { getFirestore, collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";

/**
 * ShopGrid (preset)
 * - Fetches shop items from Firestore INSIDE this component
 * - Internal placeholder add-to-cart handler (local-only for now)
 *
 * Data source options:
 *  1) collectionPath: "websites/<websiteId>/shopItems"
 *  2) websiteId: builds "websites/<websiteId>/shopItems"
 *
 * Items should ideally have fields:
 *  { name, description, imageSrc, imageAlt, price, compareAtPrice, badge, href, styles, sortIndex, createdAt }
 */
export default function ShopGrid({
  id,
  websiteId = "",          // optional helper for building default collection path
  collectionPath = "",     // preferred explicit path
  styles = {},
  className = "",
  stack,
}) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState("");

  // Local cart (placeholder) — later you’ll attach to logged-in user
  const [cart, setCart] = useState(() => {
    try {
      const key = `kairos_cart_${websiteId || "default"}`;
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const resolvedCollectionPath = useMemo(() => {
    if (collectionPath) return collectionPath;
    if (websiteId) return `websites/${websiteId}/shopItems`;
    return ""; // invalid until provided
  }, [collectionPath, websiteId]);

  // ---- styles (variables only) ----
  const {
    width = "100%",
    padding = "0px",
    gap = "14px",

    columns = "auto",
    minItemWidth = "240px",

    align = "stretch",

    radius = "0px",
    background = "transparent",
    border = "1px solid rgba(255,255,255,0.0)",

    emptyTitle = "No products yet",
    emptySubtitle = "Add items in your shop collection to show them here.",

    loadingTitle = "Loading products…",
    loadingSubtitle = "Please wait a moment.",

    errorTitle = "Couldn’t load products",
    errorSubtitle = "Check your shop collection path or Firestore rules.",

    hoverLift = "0px",
    hoverGlow = "none",
    hoverBorder = "1px solid rgba(255,255,255,0.0)",

    // query controls (optional)
    orderField = "sortIndex",
    orderDirection = "asc",
    maxItems = 60,
  } = styles;

  const template =
    columns === "auto"
      ? `repeat(auto-fit, minmax(${minItemWidth}, 1fr))`
      : `repeat(${Number(columns) || 1}, minmax(0, 1fr))`;

  const inlineStyle = {
    "--shopgrid-width": stack?.width ?? width,
    "--shopgrid-padding": padding,
    "--shopgrid-gap": gap,
    "--shopgrid-template": template,
    "--shopgrid-align": align,

    "--shopgrid-radius": radius,
    "--shopgrid-background": background,
    "--shopgrid-border": border,

    "--shopgrid-position": stack ? "absolute" : "relative",
    "--shopgrid-left": stack?.x ?? "auto",
    "--shopgrid-top": stack?.y ?? "auto",
    "--shopgrid-z": stack?.z ?? "auto",
    "--shopgrid-height": stack?.height ?? "auto",
    "--shopgrid-pointer": stack?.pointerEvents ?? "auto",

    "--shopgrid-hoverLift": hoverLift,
    "--shopgrid-hoverGlow": hoverGlow,
    "--shopgrid-hoverBorder": hoverBorder,

    "--shopgrid-gap-sm": "clamp(10px, 2.6vw, var(--shopgrid-gap))",
    "--shopgrid-padding-sm": "clamp(0px, 2vw, var(--shopgrid-padding))",
  };

  // ---- internal add-to-cart placeholder ----
  const addToCart = (item) => {
    // Placeholder behavior:
    // - stores a simple cart array in localStorage
    // - merges quantities if same item id exists
    try {
      const key = `kairos_cart_${websiteId || "default"}`;

      setCart((prev) => {
        const itemId = item?.id || item?.docId || item?.name || `item_${Date.now()}`;
        const existingIndex = prev.findIndex((x) => (x.itemId || x.id) === itemId);

        let next;
        if (existingIndex >= 0) {
          next = prev.map((x, i) =>
            i === existingIndex ? { ...x, qty: (x.qty || 1) + 1 } : x
          );
        } else {
          next = [
            ...prev,
            {
              itemId,
              name: item?.name || "Item",
              price: item?.price || "",
              imageSrc: item?.imageSrc || "",
              qty: 1,
              addedAt: Date.now(),
            },
          ];
        }

        localStorage.setItem(key, JSON.stringify(next));
        return next;
      });
    } catch (e) {
      console.error("addToCart placeholder failed:", e);
    }
  };

  // ---- fetch from Firestore (inside component) ----
  useEffect(() => {
    if (!resolvedCollectionPath) {
      setStatus("error");
      setErrorMsg("Missing collectionPath (or websiteId).");
      setItems([]);
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    const db = getFirestore();

    // collection(db, "websites", websiteId, "shopItems") is safer than parsing a string path,
    // but since you want “referenceId/path”, we accept a path string and split it.
    const parts = resolvedCollectionPath.split("/").filter(Boolean);

    if (parts.length % 2 !== 0) {
      setStatus("error");
      setErrorMsg(`Invalid collectionPath: "${resolvedCollectionPath}"`);
      setItems([]);
      return;
    }

    const colRef = collection(db, ...parts);

    let qRef;
    try {
      qRef = query(
        colRef,
        orderBy(orderField, orderDirection),
        limit(Number(maxItems) || 60)
      );
    } catch (e) {
      // If orderBy field doesn't exist / index missing, fall back to raw collection
      console.warn("ShopGrid query fallback (orderBy/limit):", e);
      qRef = colRef;
    }

    const unsub = onSnapshot(
      qRef,
      (snap) => {
        const next = snap.docs.map((d) => {
          const data = d.data() || {};
          return {
            id: d.id,
            ...data,
            docId: d.id,
          };
        });
        setItems(next);
        setStatus("ready");
      },
      (err) => {
        console.error("ShopGrid Firestore error:", err);
        setStatus("error");
        setErrorMsg(err?.message || "Firestore error");
        setItems([]);
      }
    );

    return () => unsub?.();
  }, [resolvedCollectionPath, orderField, orderDirection, maxItems]);

  const hasItems = Array.isArray(items) && items.length > 0;

  return (
    <section id={id} className={`shop-grid ${className}`} style={inlineStyle}>
      {status === "loading" ? (
        <div className="shopgrid-state">
          <div className="shopgrid-state-title">{loadingTitle}</div>
          <div className="shopgrid-state-subtitle">{loadingSubtitle}</div>
        </div>
      ) : status === "error" ? (
        <div className="shopgrid-state">
          <div className="shopgrid-state-title">{errorTitle}</div>
          <div className="shopgrid-state-subtitle">
            {errorSubtitle}
            {errorMsg ? ` (${errorMsg})` : ""}
          </div>
        </div>
      ) : hasItems ? (
        items.map((item, idx) => (
          <ShopItemCard
            key={item?.id || idx}
            id={item?.id || `${id || "shop"}-item-${idx}`}
            name={item?.name || "Product"}
            description={item?.description || ""}
            imageSrc={item?.imageSrc || ""}
            imageAlt={item?.imageAlt || item?.name || "Product image"}
            price={item?.price || ""}
            compareAtPrice={item?.compareAtPrice || ""}
            badge={item?.badge || ""}
            href={item?.href || ""}
            onAddToCart={() => addToCart(item)}
            styles={item?.styles || {}}
          />
        ))
      ) : (
        <div className="shopgrid-state">
          <div className="shopgrid-state-title">{emptyTitle}</div>
          <div className="shopgrid-state-subtitle">{emptySubtitle}</div>
        </div>
      )}

      {/* Placeholder debug badge: remove later */}
      <div className="shopgrid-cart-badge" aria-hidden="true">
        Cart: {cart?.reduce?.((sum, x) => sum + (x.qty || 1), 0) || 0}
      </div>
    </section>
  );
}