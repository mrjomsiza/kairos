// normalizeTreeBundle.js (UPDATED for HTML/CSS fragment components)

// ✅ include all your components (unchanged)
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

// ✅ leaf nodes must not have children in the tree (unchanged)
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

const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
const safeStr = (x) => (typeof x === "string" ? x : "");

function normalizeType(type) {
  const t = String(type || "");
  if (t === "Container") return "Div";
  return t;
}

function stripTreeNode(node) {
  const id = String(node?.id || "");
  const type = normalizeType(node?.type);
  return {
    id,
    type,
    ...(Array.isArray(node?.children)
      ? { children: node.children.map(stripTreeNode) }
      : {}),
  };
}

function collectTreeIds(node, out = new Set()) {
  out.add(String(node.id));
  if (Array.isArray(node.children)) node.children.forEach((c) => collectTreeIds(c, out));
  return out;
}

function defaultHtmlForType({ id, type }) {
  const t = String(type || "Div");
  const marker = `data-k-cmp="${id}"`;

  // Containers
  if (t === "Page") return `<div ${marker} class="k-page">{{children}}</div>`;
  if (t === "Section") return `<section ${marker} class="k-section">{{children}}</section>`;
  if (t === "Row") return `<div ${marker} class="k-row">{{children}}</div>`;
  if (t === "Column") return `<div ${marker} class="k-col">{{children}}</div>`;
  if (t === "Grid") return `<div ${marker} class="k-grid">{{children}}</div>`;
  if (t === "Stack") return `<div ${marker} class="k-stack">{{children}}</div>`;
  if (t === "Card") return `<div ${marker} class="k-card">{{children}}</div>`;
  if (t === "Div") return `<div ${marker} class="k-div">{{children}}</div>`;
  if (t === "Header") return `<header ${marker} class="k-header">{{children}}</header>`;
  if (t === "Footer") return `<footer ${marker} class="k-footer">{{children}}</footer>`;
  if (t === "NavigationBar") return `<nav ${marker} class="k-nav">{{children}}</nav>`;
  if (t === "Ul") return `<ul ${marker} class="k-ul">{{children}}</ul>`;
  if (t === "Li") return `<li ${marker} class="k-li">{{children}}</li>`;

  // Leaves
  if (t === "Text") return `<p ${marker} class="k-text">Text</p>`;
  if (t === "Button") return `<a ${marker} class="k-btn" href="#">Click</a>`;
  if (t === "Image") return `<img ${marker} class="k-img" src="" alt="" />`;
  if (t === "Divider") return `<hr ${marker} class="k-divider" />`;
  if (t === "Video") return `<div ${marker} class="k-video"></div>`;
  if (t === "Select") return `<select ${marker} class="k-select"></select>`;
  if (t === "Dropdown") return `<div ${marker} class="k-dropdown"></div>`;
  if (t === "ProfileIndicator") return `<div ${marker} class="k-profile"></div>`;
  if (t === "ShopItemCard") return `<div ${marker} class="k-product"></div>`;
  if (t === "ShopGrid") return `<div ${marker} class="k-shopgrid">{{children}}</div>`;

  // Forms
  if (t === "Form")
    return `<form ${marker} class="k-form" method="POST" action="/submit">{{children}}</form>`;
  if (t === "EmailSubscriptionForm")
    return `<form ${marker} class="k-form" method="POST" action="/submit"><input class="k-input" type="email" name="email" placeholder="Email" /><button class="k-btn" type="submit">Subscribe</button></form>`;

  // Fallback
  return `<div ${marker} class="k-${t.toLowerCase()}">${LEAF_TYPES.has(t) ? "" : "{{children}}"}</div>`;
}

export function normalizeHtmlCssTreeBundle(raw) {
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

  if (!parsed?.page) throw new Error("AI invalid: missing page");
  if (!Array.isArray(parsed?.components)) throw new Error("AI invalid: missing components list");

  const page = parsed.page;

  if (normalizeType(page.type) !== "Page") throw new Error("AI invalid: page.type must be 'Page'");

  // Normalize page shell
  const pageId = String(page.id || "home");
  const props = isObj(page.props) ? { ...page.props } : {};
  if (!props.rootId) props.rootId = "root";
  if (!Array.isArray(page.children)) page.children = [];

  const rootId = String(props.rootId);

  // Normalize/strip tree nodes
  const cleanChildren = page.children.map((n) => {
    const stripped = stripTreeNode(n);
    return { ...stripped, type: normalizeType(stripped.type) };
  });

  // Validate tree nodes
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

  // Root enforcement
  const rootNode = cleanChildren.find((n) => String(n?.id) === rootId);
  if (!rootNode) throw new Error(`AI invalid: missing page root node id="${rootId}"`);
  if (String(rootNode.type) !== "Column") {
    throw new Error(`AI invalid: root node "${rootId}" must have type "Column"`);
  }

  // Build components map (HTML/CSS format)
  const componentsMap = new Map();
  for (const c of parsed.components) {
    if (!c?.id || !c?.type) throw new Error("AI invalid: component missing id/type");

    const id = String(c.id);
    const type = normalizeType(c.type);

    if (!ALLOWED_TYPES.has(type)) throw new Error(`AI invalid: illegal component type ${type}`);
    if (componentsMap.has(id)) throw new Error(`AI invalid: duplicate component id ${id}`);

    // ✅ NEW: html/css
    const htmlIn = safeStr(c.html);
    const cssIn = safeStr(c.css);

    // Back-compat optional fields (keep if present)
    const propsOld = isObj(c.props) ? c.props : undefined;
    const stylesOld = isObj(c.styles) ? c.styles : undefined;
    const stackOld = isObj(c.stack) ? c.stack : undefined;

    componentsMap.set(id, {
      id,
      type,
      html: htmlIn,
      css: cssIn,
      ...(propsOld ? { props: propsOld } : {}),
      ...(stylesOld ? { styles: stylesOld } : {}),
      ...(stackOld ? { stack: stackOld } : {}),
    });
  }

  // Ensure Page component doc exists (home)
  if (!componentsMap.has(pageId)) {
    componentsMap.set(pageId, {
      id: pageId,
      type: "Page",
      html: defaultHtmlForType({ id: pageId, type: "Page" }),
      css: "",
    });
  } else {
    const doc = componentsMap.get(pageId);
    if (doc.type !== "Page") throw new Error(`AI invalid: component doc id="${pageId}" must have type "Page"`);
    if (!safeStr(doc.html)) {
      doc.html = defaultHtmlForType({ id: pageId, type: "Page" });
    }
    if (typeof doc.css !== "string") doc.css = "";
  }

  // Ensure every tree node id has a component doc
  const idsInTree = new Set();
  cleanChildren.forEach((n) => collectTreeIds(n, idsInTree));

  for (const id of idsInTree) {
    const existing = componentsMap.get(id);
    if (!existing) {
      // Create minimal component doc so renderer won't fail
      // Type comes from the tree node
      const nodeType =
        (function findType(nodes) {
          const walk = (arr) => {
            for (const n of arr) {
              if (String(n.id) === id) return String(n.type);
              if (Array.isArray(n.children)) {
                const r = walk(n.children);
                if (r) return r;
              }
            }
            return "";
          };
          return walk(nodes);
        })(cleanChildren) || "Div";

      componentsMap.set(id, {
        id,
        type: nodeType,
        html: defaultHtmlForType({ id, type: nodeType }),
        css: "",
      });
    } else {
      // Ensure html exists (for new renderer)
      if (!safeStr(existing.html)) {
        existing.html = defaultHtmlForType({ id, type: existing.type });
      }
      if (typeof existing.css !== "string") existing.css = "";
    }
  }

  return {
    page: {
      id: pageId,
      type: "Page",
      props: {
        name: props.name || "Home",
        description: props.description || "",
        pageId: pageId,
        rootId: rootId,
        ...props,
      },
      styles: isObj(page.styles) ? page.styles : {},
      children: cleanChildren,
    },
    components: Array.from(componentsMap.values()),
  };
}