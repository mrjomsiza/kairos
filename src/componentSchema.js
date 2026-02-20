export const ALLOWED_COMPONENTS = [
    "Page",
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
  ];
  
  export const COMPONENT_RULES = `
  You are generating a website as JSON using ONLY the allowed components.
  
  Rules:
  - Output valid JSON only.
  - Use "type" from allowed list.
  - Every node must have: id, type, props, styles.
  - children is optional (array of nodes).
  - Keep props simple strings/numbers/booleans/arrays.
  - Use inline-safe values for styles (strings like "16px", "rgba(...)", "#fff").
  - Make a single page only.
  `;