export const ALLOWED_COMPONENTS = [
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
  ];
  
  export const COMPONENT_RULES = `
  You are generating a website as JSON using ONLY the allowed components.
  
  Rules:
  - Output valid JSON only.
  - Use "type" from allowed list.
  - Every node must have: id, type, props, styles.
  - Every node must be unique,
  - All components can carry children, except Text, Image and Button.
  - Stack is an section that is able to stack children on the z-index axis, children in the Stack should have position absolute, with z-index, left and top values and pontiner events.
  - children is optional (array of nodes).
  - Keep props simple strings/numbers/booleans/arrays.
  - Use inline-safe values for styles (strings like "16px", "rgba(...)", "#fff").
  - Make a single page only.
  `;