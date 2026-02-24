import { getLatestDefaultsVersion } from "./DefaultResolve";

// ✅ include all your components
const ALLOWED_TYPES = new Set([
  "Page",
  "Column",
  "Row",
  "Section",
  "Container",
  "Grid",
  "Stack",
  "Text",
  "Image",
  "Button",
  "Card",
  "NavigationBar",
  "Footer",
  "Divider",
  "Video",
  "Form",
  "EmailSubscriptionForm",
]);

// ✅ leaf nodes must not have children in the tree
const LEAF_TYPES = new Set([
  "Text",
  "Image",
  "Button",
  "Divider",
  "Video",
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

export function normalizeTreeBundle(raw) {
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

  console.log("Here's the data after entering normaliseTreeBundle:\n", parsed);

  if (!parsed?.page) throw new Error("AI invalid: missing page");
  if (!Array.isArray(parsed?.components)) throw new Error("AI invalid: missing components list");

  const page = parsed.page;

  // Page sanity
  if (page.type !== "Page") throw new Error("AI invalid: page.type must be 'Page'");

  page.props = { ...(page.props || {}) };
  if (!page.props.rootId) page.props.rootId = "root";
  if (!Array.isArray(page.children)) page.children = [];

  // ✅ string-safe root check (pre-strip)
  const rootId = String(page.props.rootId);
  const root = page.children.find((n) => String(n?.id) === rootId);
  if (!root) throw new Error(`AI invalid: missing page root node id="${rootId}"`);

  // 1) Clean tree: strip props/styles from tree nodes
  const cleanChildren = page.children.map(stripTreeNode);

  // 2) Validate types + leaf children rules
  const validateNode = (n) => {
    if (!n.id || !n.type) throw new Error("AI invalid: tree node missing id/type");
    if (!ALLOWED_TYPES.has(n.type)) throw new Error(`AI invalid: illegal type ${n.type}`);

    if (LEAF_TYPES.has(n.type) && Array.isArray(n.children) && n.children.length > 0) {
      throw new Error(`AI invalid: ${n.type} cannot have children`);
    }

    if (Array.isArray(n.children)) n.children.forEach(validateNode);
  };
  cleanChildren.forEach(validateNode);

  // 3) Build a map for components list (✅ keys as strings)
  const componentsMap = new Map();
  for (const c of parsed.components) {
    if (!c?.id || !c?.type) throw new Error("AI invalid: component missing id/type");
    if (!ALLOWED_TYPES.has(c.type)) throw new Error(`AI invalid: illegal component type ${c.type}`);

    const id = String(c.id);
    const type = String(c.type);

    if (componentsMap.has(id)) throw new Error(`AI invalid: duplicate component id ${id}`);

    // ✅ defaults version stored (Option A); does NOT merge defaults here.
    // - if AI provides defaultsVersion, accept it
    // - else fall back to latest version for that type
    // - if resolver isn't ready, fall back to "v1"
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
      defaultsVersion, // ✅ saved to Firestore for later "upgrade defaults" UI
      props: c.props && typeof c.props === "object" ? c.props : {},
      styles: c.styles && typeof c.styles === "object" ? c.styles : {},
      ...(c.stack && typeof c.stack === "object" ? { stack: c.stack } : {}),
    });
  }

  // 4) Ensure every tree id exists in components list
  const idsInTree = new Set();
  cleanChildren.forEach((n) => collectTreeIds(n, idsInTree));

  for (const id of idsInTree) {
    if (!componentsMap.has(id)) {
      throw new Error(`AI invalid: tree references missing component doc id="${id}"`);
    }
  }

  // ✅ Return normalized bundle, tree preserved exactly as nested children
  return {
    page: {
      id: page.id || "home",
      type: "Page",
      props: page.props || { name: "Home", description: "", pageId: "home", rootId: "root" },
      styles: page.styles && typeof page.styles === "object" ? page.styles : {},
      children: cleanChildren, // ✅ nested structure preserved + ordered
    },
    components: Array.from(componentsMap.values()),
  };
}