const ALLOWED_TYPES = new Set([
    "Page","Column","Row","Section","Container","Grid","Stack","Text","Image","Button","Card","NavigationBar","Footer"
  ]);
  
  const LEAF_TYPES = new Set(["Text", "Image", "Button"]);
  
  function stripTreeNode(node) {
    // ensure the tree node is light
    return {
      id: String(node.id),
      type: String(node.type),
      ...(Array.isArray(node.children) ? { children: node.children.map(stripTreeNode) } : {})
    };
  }
  
  function collectTreeIds(node, out = new Set()) {
    out.add(node.id);
    if (Array.isArray(node.children)) node.children.forEach((c) => collectTreeIds(c, out));
    return out;
  }
  
  export function normalizeTreeBundle(raw) {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  
    // if (!parsed?.page) throw new Error("AI invalid: missing page");
    // if (!Array.isArray(parsed?.components)) throw new Error("AI invalid: missing components list");
  
    const page = parsed.page;
  
    // Page sanity
    if (page.type !== "Page") throw new Error("AI invalid: page.type must be 'Page'");
    if (!page.props?.rootId) page.props = { ...(page.props || {}), rootId: "root" };
    if (!Array.isArray(page.children)) page.children = [];
  
    // Ensure root node exists
    const root = page.children.find((n) => n?.id === page.props.rootId);
    if (!root) throw new Error("AI invalid: missing page root node");
  
    // 1) Clean tree: strip props/styles if model accidentally included them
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
  
    // 3) Build a map for components list
    const componentsMap = new Map();
    for (const c of parsed.components) {
      if (!c?.id || !c?.type) throw new Error("AI invalid: component missing id/type");
      if (!ALLOWED_TYPES.has(c.type)) throw new Error(`AI invalid: illegal component type ${c.type}`);
      if (componentsMap.has(c.id)) throw new Error(`AI invalid: duplicate component id ${c.id}`);
  
      componentsMap.set(c.id, {
        id: String(c.id),
        type: String(c.type),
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
  
    // 5) Return normalized bundle
    const normalized = {
      page: {
        id: page.id || "page-home",
        type: "Page",
        props: page.props || { name: "Home", description: "", pageId: "home", rootId: "root" },
        styles: page.styles && typeof page.styles === "object" ? page.styles : {},
        children: cleanChildren,
      },
      components: Array.from(componentsMap.values()),
    };
  
    return normalized;
  }