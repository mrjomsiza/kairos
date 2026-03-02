import { getLatestDefaultsVersion } from "./DefaultResolve";

// ✅ include all your components (updated)
const ALLOWED_TYPES = new Set([
  "Page",
  "Header",
  "Section",
  "Div",          // ✅ replaces Container
  "Row",
  "Column",
  "Grid",
  "Stack",

  "Text",
  "Image",
  "Video",

  "Button",
  "Card",
  "Divider",

  "Form",
  "EmailSubscriptionForm",

  "NavigationBar",
  "Footer",

  // Lists
  "Ul",
  "Li",

  // Inputs
  "Select",
  "Dropdown",

  // Shop presets
  "ShopItemCard",
  "ShopGrid",

  // Nav preset
  "ProfileIndicator",
]);

// ✅ leaf nodes must not have children in the tree (updated)
const LEAF_TYPES = new Set([
  "Text",
  "Image",
  "Button",
  "Divider",
  "Video",
  "ShopItemCard",
  "Select",
  "Dropdown",
  "ProfileIndicator",
]);

function stripTreeNode(node) {
  return {
    id: String(node.id),
    type: String(node.type),
    ...(Array.isArray(node.children)
      ? { children: node.children.map(stripTreeNode) }
      : {}),
  };
}

function collectTreeIds(node, out = new Set()) {
  out.add(String(node.id));
  if (Array.isArray(node.children)) node.children.forEach((c) => collectTreeIds(c, out));
  return out;
}

function normalizeType(type) {
  const t = String(type || "");

  // ✅ Back-compat: old bundles may say Container
  if (t === "Container") return "Div";

  return t;
}

export function normalizeTreeBundle(raw) {
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

  console.log("Here's the data after entering normaliseTreeBundle:\n", parsed);

  if (!parsed?.page) throw new Error("AI invalid: missing page");
  if (!Array.isArray(parsed?.components)) throw new Error("AI invalid: missing components list");

  const page = parsed.page;

  if (normalizeType(page.type) !== "Page") throw new Error("AI invalid: page.type must be 'Page'");

  page.props = { ...(page.props || {}) };
  if (!page.props.rootId) page.props.rootId = "root";
  if (!Array.isArray(page.children)) page.children = [];

  const rootId = String(page.props.rootId);
  const root = page.children.find((n) => String(n?.id) === rootId);
  if (!root) throw new Error(`AI invalid: missing page root node id="${rootId}"`);

  const cleanChildren = page.children.map((n) => {
    const stripped = stripTreeNode(n);
    return { ...stripped, type: normalizeType(stripped.type) };
  });

  const validateNode = (n) => {
    if (!n.id || !n.type) throw new Error("AI invalid: tree node missing id/type");

    n.type = normalizeType(n.type);

    if (!ALLOWED_TYPES.has(n.type)) throw new Error(`AI invalid: illegal type ${n.type}`);

    if (LEAF_TYPES.has(n.type) && Array.isArray(n.children) && n.children.length > 0) {
      throw new Error(`AI invalid: ${n.type} cannot have children`);
    }

    if (Array.isArray(n.children)) n.children.forEach(validateNode);
  };
  cleanChildren.forEach(validateNode);

  const componentsMap = new Map();
  for (const c of parsed.components) {
    if (!c?.id || !c?.type) throw new Error("AI invalid: component missing id/type");

    const id = String(c.id);
    const type = normalizeType(c.type);

    if (!ALLOWED_TYPES.has(type)) throw new Error(`AI invalid: illegal component type ${type}`);
    if (componentsMap.has(id)) throw new Error(`AI invalid: duplicate component id ${id}`);

    let defaultsVersion = c.defaultsVersion;
    if (!defaultsVersion) {
      try {
        defaultsVersion = getLatestDefaultsVersion?.(type) || "v1";
      } catch {
        defaultsVersion = "v1";
      }
    }

    componentsMap.set(id, {
      id,
      type,
      defaultsVersion,
      props: c.props && typeof c.props === "object" ? c.props : {},
      styles: c.styles && typeof c.styles === "object" ? c.styles : {},
      ...(c.stack && typeof c.stack === "object" ? { stack: c.stack } : {}),
    });
  }

  // ✅ NEW: enforce Page component doc exists
  const pageId = String(page.id || "home");
  const pageDoc = componentsMap.get(pageId);
  if (!pageDoc) {
    throw new Error(`AI invalid: missing Page component doc id="${pageId}" in components`);
  }
  if (pageDoc.type !== "Page") {
    throw new Error(`AI invalid: component doc id="${pageId}" must have type "Page"`);
  }

  const idsInTree = new Set();
  cleanChildren.forEach((n) => collectTreeIds(n, idsInTree));

  for (const id of idsInTree) {
    if (!componentsMap.has(id)) {
      throw new Error(`AI invalid: tree references missing component doc id="${id}"`);
    }
  }

  return {
    page: {
      id: page.id || "home",
      type: "Page",
      props: page.props || { name: "Home", description: "", pageId: "home", rootId: "root" },
      styles: page.styles && typeof page.styles === "object" ? page.styles : {},
      children: cleanChildren,
    },
    components: Array.from(componentsMap.values()),
  };
}