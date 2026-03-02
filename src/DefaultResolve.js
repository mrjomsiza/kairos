// src/DefaultResolve.js
import { DEFAULTS_BY_TYPE } from "./DefaultsByType";

const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

export function getLatestDefaultsVersion(type) {
  const t = String(type || "");
  return DEFAULTS_BY_TYPE?.[t]?.latest || "v1";
}

export function getDefaults(type, version) {
  const t = String(type || "");
  const entry = DEFAULTS_BY_TYPE?.[t];
  if (!entry) return { props: {}, styles: {}, version: "none" };

  const v = version && entry.versions?.[version] ? version : entry.latest;
  const def = entry.versions?.[v] || { props: {}, styles: {} };

  return {
    props: isObj(def.props) ? def.props : {},
    styles: isObj(def.styles) ? def.styles : {},
    version: v,
  };
}

export function mergeWithDefaults(type, defaultsVersion, storedProps, storedStyles) {
  const { props: defProps, styles: defStyles, version } = getDefaults(type, defaultsVersion);

  // ✅ defaults fill gaps; stored overrides win
  const finalProps = { ...defProps, ...(isObj(storedProps) ? storedProps : {}) };
  const finalStyles = { ...defStyles, ...(isObj(storedStyles) ? storedStyles : {}) };

  return { props: finalProps, styles: finalStyles, defaultsVersion: version };
}