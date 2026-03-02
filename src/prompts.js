import { userIntentModel } from "./models";
import { DEFAULTS_BY_TYPE } from "./DefaultsByType";

export async function getUserIntent(userMessage, chattingName = "") {
    const userName = (chattingName || "There").trim();
  
    const prompt = `
  The user's name is "${userName}" and the user is chatting to a website builder called Kairos.
  
  Interpret what the user is doing or wanting to do and return a phrase from this list:
  1. Changing website description
  2. Changing website name
  3. Editing website
  4. Regenerate Page Again
  5. Kairos can't do that yet
  
  Return JSON with exactly these keys:
  - userIntent (return 1 word and strictly return one of the phrases given, always return one of these.)
  - friendlyResponse (4-5 words describing what Kairos will do based on the user's interpreted prompt)
  
  User idea: "${userMessage}"
  `.trim();
  
    const result = await userIntentModel.generateContent(prompt);
  
    const text = result.response.text();
    const parsed = JSON.parse(text);
  
    return {
      userIntent: (parsed.userIntent || "").trim(),
      friendlyResponse: (parsed.friendlyResponse || "").trim(),
    };
}

export function buildComponentTreePrompt({ websiteName, websiteDescription, userRequest }) {
  console.log("Component Tree Building Prompt Started.");

  return `
You are Kairos, a website builder.

Website name: "${websiteName}"
Website description: "${websiteDescription}"
User request: "${userRequest}"

Allowed components (types must match EXACTLY):
Page, Header, Section, Div, Row, Column, Grid, Stack, Text, Image, Video, Button, Card, NavigationBar, Footer, Divider, Form, EmailSubscriptionForm, Ul, Li, Select, Dropdown, ShopItemCard, ShopGrid, ProfileIndicator

These are components defaults by type, please keep these in mind when generating components as they will be injected at render time:
- "${DEFAULTS_BY_TYPE}"

You MUST output VALID JSON ONLY.
No markdown. No commentary. No backticks.

GOAL
Generate a single one-page website in:
- a nested TREE (page.children) with ids/types/children only
- a FLAT LIST (components) containing props/styles for every id in the tree PLUS the Page doc

CRITICAL OUTPUT RULES
1) page.children is the TREE (structure only):
   Each tree node MUST be ONLY:
   - id: string
   - type: one of the Allowed components (EXCEPT Page — see rule 3)
   - children: optional array of tree nodes
   NEVER include props/styles/stack inside tree nodes.

2) components is a FLAT LIST of component docs for EVERY id used in the tree.
   Each component doc MUST be:
   {
     "id": string,
     "type": string,
     "defaultsVersion": "v1",
     "props": object,
     "styles": object,
     "stack": object (OPTIONAL, only when positioning inside Stack)
   }
   Do NOT include "children" inside component docs.

3) PAGE WRAPPER RULE (VERY IMPORTANT):
   - The Page component is NOT a tree node.
   - The Page component exists as:
     A) page: { id:"home", type:"Page", props/styles/meta }
     B) a component doc inside "components" with: { id:"home", type:"Page", ... }
   - The tree root MUST be the node with id "root" (NOT a Page node).

4) IDs:
   - Every id must be unique across the entire response.
   - page.id MUST be "home"
   - page.props.rootId MUST be "root"
   - The TREE MUST include the node: { "id": "root", "type": "Column" or "Div", ... }

5) Leaf rules:
   - Text, Image, Button, Divider, Video, ShopItemCard, Select, Dropdown, ProfileIndicator are LEAF components => they must have NO children in the tree.

6) STYLES + PROPS MUST match Kairos component API EXACTLY.
   Do NOT use CSS keys like borderRadius/backgroundColor/boxShadow.
   Use ONLY the exact keys listed in the contract.

7) IMPORTANT (Defaults):
   - Your components already have defaults.
   - In "styles", include ONLY overrides you actually need for the design.
   - Do not repeat every default key unless you want to override it.

========================================
COMPONENT PROP + STYLE CONTRACT (IMPORTANT)
========================================

PAGE
- props: { name, description, pageId, rootId }
- styles keys allowed:
  maxWidth, center, padding, gap, minHeight, align, background, blur, border, radius, shadow

DIV
- props: {}
- styles keys allowed:
  width, maxWidth, padding, margin, minHeight, height,
  background, border, radius,
  display, direction, gap, justify, wrap, align,
  hoverLift, hoverGlow, hoverBorder

HEADER
- props: {}
- styles keys allowed:
  width, padding, margin, radius, background, border, blur, shadow, align, justify, gap, wrap, sticky, top, zIndex

NAVIGATIONBAR
- props:
  brand: string
  links: [{ label: string, href: string }]
  action: optional { label: string, href: string }
- styles keys allowed:
  width, padding, radius, background, border, blur

FOOTER
- props:
  brand: string
  tagline: string
  columns: [{ title: string, links: [{ label: string, href: string }] }]
  copyright: string
- styles keys allowed:
  width, padding, radius, background, border

SECTION
- props: {}
- styles keys allowed:
  direction, gap, padding, radius, background, border, align, justify, width, minHeight,
  hoverLift, hoverGlow, hoverBorder

ROW
- props: {}
- styles keys allowed:
  width, gap, padding, align, justify, wrap, background, border, radius,
  hoverLift, hoverGlow, hoverBorder

COLUMN
- props: {}
- styles keys allowed:
  width, gap, padding, align, justify, background, border, radius,
  hoverLift, hoverGlow, hoverBorder

GRID
- props: {}
- styles keys allowed:
  columns, gap, padding, width, align, minItemWidth, radius, background, border,
  hoverLift, hoverGlow, hoverBorder
- columns can be number OR "auto"

STACK
- props: {}
- styles keys allowed:
  width, height, padding, margin, radius, background, border, blur, shadow, overflow
- children of Stack may include "stack" positioning objects in their component docs

CARD
- props:
  title: string (optional)
  subtitle: string (optional)
- styles keys allowed:
  width, padding, radius, background, border, shadow, hoverLift, hoverGlow, hoverBorder

TEXT
- props:
  text: string
  variant: "h1" | "h2" | "h3" | "p" | "span"
- styles keys allowed:
  color, fontSize, fontWeight, lineHeight, letterSpacing, align, maxWidth, margin, opacity,
  background, padding, radius, border, blur,
  href, target, rel,
  linkColor, linkHoverColor, linkUnderline, linkHoverUnderline, linkHoverBg, linkHoverLift

IMAGE
- props: { src, alt }
- styles keys allowed:
  width, height, radius, objectFit, opacity, border, shadow, background

BUTTON
- props: { text, href, onClick }
  - href can be "" for normal button
  - onClick must be a string action name like "handleGetStarted" (not a real function)
- styles keys allowed:
  width, padding, radius, fontSize, fontWeight, color, background, border, shadow, align, disabled

DIVIDER
- props: { orientation: "horizontal" | "vertical" }
- styles keys allowed:
  thickness, length, color, margin, radius, glow

VIDEO
- props:
  mode: "embed" | "file"
  src: string
  poster: string
  controls: boolean
  autoPlay: boolean
  muted: boolean
  loop: boolean
  title: string
- styles keys allowed:
  width, height, radius, border, background, shadow, opacity

EMAILSUBSCRIPTIONFORM
- props:
  title, subtitle, placeholder, buttonText, onSubmit (string action name)
- styles keys allowed:
  width, radius, padding, background, border, blur

FORM
- props:
  title, subtitle, fields: [{ name, label, type, placeholder, required }], submitText, onSubmit (string action name)
- styles keys allowed:
  width, radius, padding, background, border, blur

SELECT
- props: { label, value, options: [{label,value}], onChange (string action name optional) }
- styles keys allowed:
  width, padding, radius, border, background, color, labelColor, focusBorder, focusRing

DROPDOWN
- props: { label, name, value, options: [{label,value,href}], onChange (string action name optional) }
- styles keys allowed:
  width, minWidth, padding, radius, border, background, blur,
  labelColor, textColor, placeholder,
  menuRadius, menuBorder, menuBackground, menuShadow, menuPadding, menuGap, menuMaxHeight,
  itemPadding, itemRadius, itemHoverBg, itemHoverLift, itemActiveBg, itemActiveBorder,
  caret, caretOpacity,
  menuTop, menuRight, menuLeft,
  hoverBg, hoverLift

SHOPGRID (preset)
- props: { websiteId, collectionPath }
- styles keys allowed:
  width, padding, gap, columns, minItemWidth, align, radius, background, border,
  emptyTitle, emptySubtitle, loadingTitle, loadingSubtitle, errorTitle, errorSubtitle,
  hoverLift, hoverGlow, hoverBorder,
  orderField, orderDirection, maxItems

SHOPITEMCARD (preset leaf)
- props: { name, description, imageSrc, imageAlt, price, compareAtPrice, badge, href, onAddToCart }
- styles keys allowed:
  width, padding, radius, background, border, shadow,
  mediaHeight, mediaRadius,
  titleSize, descSize, priceSize,
  hoverLift, hoverGlow, hoverBorder,
  btnBg, btnBorder, btnRadius

PROFILEINDICATOR (preset leaf)
- props: { userName, isLoggedIn, onClick (string action name optional) }
- styles keys allowed:
  padding, radius, background, border, gap, textColor, hoverBg, hoverLift

STACK POSITIONING (only when needed)
- If a component should be positioned inside a Stack, include a "stack" object in THAT component doc:
stack keys allowed: x, y, z, width, height, pointerEvents
Example:
"stack": { "x":"40px", "y":"30px", "z":2, "width":"320px", "height":"auto", "pointerEvents":"auto" }

========================================
DESIGN GUIDANCE
========================================
- Use NavigationBar at top and Footer at bottom.
- Use 10 sections per page.
- Use Div inside Sections when you need maxWidth centering.
- Use a Grid for features/services (columns: "auto", minItemWidth: "240px").
- Use ONE Stack section for a hero/CTA with layered elements.
- Ensure every component in the tree has a matching component doc in "components".
- Ensure there is also a Page component doc with id "home".

RETURN EXACTLY THIS JSON SHAPE
{
  "page": {
    "id": "home",
    "type": "Page",
    "props": { "name": "Home", "description": "...", "pageId": "home", "rootId": "root" },
    "styles": { ...PAGE_STYLES },
    "children": [
      {
        "id": "root",
        "type": "Column",
        "children": [
          { "id": "nav_1", "type": "NavigationBar" },
          { "id": "section_1", "type": "Section", "children": [ ... ] },
          { "id": "footer_1", "type": "Footer" }
        ]
      }
    ]
  },
  "components": [
    { "id": "home", "type": "Page", "defaultsVersion": "v1", "props": { "name":"Home","description":"...","pageId":"home","rootId":"root" }, "styles": { ...PAGE_STYLES } },
    { "id": "root", "type": "Column", "defaultsVersion": "v1", "props": {}, "styles": {} },
    { "id": "nav_1", "type": "NavigationBar", "defaultsVersion": "v1", "props": { ... }, "styles": { ... } },
    { "id": "section_1", "type": "Section", "defaultsVersion": "v1", "props": {}, "styles": { ... } },
    { "id": "footer_1", "type": "Footer", "defaultsVersion": "v1", "props": { ... }, "styles": { ... } }
  ]
}
`.trim();
}




// You can reuse one model instance or create a dedicated one
// e.g. const editPlanModel = genAI.getGenerativeModel({ model: "..." });
export function getEditPlanFromAIPrompt({ userRequest, pageContext }) {
    return `
  You are Kairos. Decide the minimal safe edit plan.
  
  User request:
  "${userRequest}"
  
  Current page context:
  - pageId: ${pageContext?.pageId}
  - rootId: ${pageContext?.rootId}
  - treeSummary (all nodes): ${JSON.stringify(pageContext?.treeSummary || [])}
  
  Return VALID JSON ONLY with EXACT keys:
  {
    "editType": "stylesOnly" | "structure",
    "targets": ["id1","id2"],
    "friendlyResponse": "short message"
  }
  
  Rules:
  - If user asks to ADD/REMOVE/REORDER/MOVE components/sections/layout => editType="structure"
  - If user asks to change colors/text/spacing/images/button label etc WITHOUT layout move => editType="stylesOnly"
  - For stylesOnly: targets MUST be component ids that exist in treeSummary.
  - If user is vague: choose the most likely 1-3 targets from the treeSummary by matching names like "hero", "nav", "footer", "button", "title", "section".
  - targets must be an array (can be empty only if truly impossible).
  - friendlyResponse: 4–10 words.
  
  Return JSON only.
    `.trim();
  }

export function getComponentPatchFromAIPrompt({
    userRequest,
    treeSummary,
    targetComponents,
  }) {
    return `
  You are Kairos. The user wants STYLE/PROP changes only.
  Return a PATCH for the components listed below.
  
  User request:
  "${userRequest}"
  
  Tree summary (for context):
  ${JSON.stringify(treeSummary || [])}
  
  Target components (FULL DOCS from Firestore):
  ${JSON.stringify(targetComponents || [], null, 0)}
  
  Return VALID JSON ONLY with EXACT keys:
  {
    "componentUpdates": [
      {
        "id": "componentId",
        "propsPatch": { ...optional },
        "stylesPatch": { ...optional },
        "stackPatch": { ...optional },
        "removeProps": ["key1","key2"],
        "removeStyles": ["key1","key2"],
        "removeStack": ["key1","key2"]
      }
    ],
    "friendlyResponse": "short message"
  }
  
  Rules:
  - Only edit the provided targetComponents. Do NOT invent ids.
  - Use PATCHES only: include ONLY the keys that must change.
  - If user changes text of Text component: set propsPatch.text
  - If user changes image: set propsPatch.src / propsPatch.alt
  - If user changes button label: set propsPatch.text
  - Do NOT return full props/styles, only patches.
  - removeProps/removeStyles/removeStack: include keys to delete if user wants to remove a value.
  - friendlyResponse: 4–10 words.
  
  Return JSON only.
    `.trim();
  }

export function getStructurePatchFromAIPrompt({
    userRequest,
    pageTree,
    treeSummary,
  }) {
    return `
  You are Kairos. The user wants a STRUCTURE (layout/tree) change.
  
  User request:
  "${userRequest}"
  
  Current tree (nested, authoritative):
  ${JSON.stringify(pageTree || [], null, 0)}
  
  Tree summary:
  ${JSON.stringify(treeSummary || [])}
  
  Return VALID JSON ONLY with EXACT keys:
  {
    "treePatch": {
      "op": "replaceTree" | "insertNode" | "removeNode" | "moveNode" | "updateNodeType",
      "payload": { ... }
    },
    "componentCreates": [
      { "id":"...", "type":"...", "defaultsVersion":"v1", "props":{}, "styles":{}, "stack":{...optional} }
    ],
    "componentDeletes": ["id1","id2"],
    "componentUpdates": [
      { "id":"...", "propsPatch":{}, "stylesPatch":{}, "stackPatch":{}, "removeProps":[], "removeStyles":[], "removeStack":[] }
    ],
    "friendlyResponse": "short message"
  }
  
  Patch payload specs:
  1) replaceTree:
     payload = { "tree": [ ...FULL NEW TREE NODES... ] }
     Tree nodes must be ONLY {id,type,children?} (NO props/styles/stack)
  
  2) insertNode:
     payload = { "parentId":"...", "index": 0, "node": { "id":"...", "type":"...", "children":[...]? } }
     Also include a matching componentCreates entry for the new id.
  
  3) removeNode:
     payload = { "id":"..." }
     Also include that id (and any removed descendants) in componentDeletes.
  
  4) moveNode:
     payload = { "id":"...", "newParentId":"...", "newIndex": 0 }
  
  5) updateNodeType:
     payload = { "id":"...", "newType":"..." }
     If changing type requires new props/styles, include componentUpdates patches.
  
  Rules:
  - Tree MUST keep root node id "root" and type "Column".
  - Do NOT invent ids unless you also include them in componentCreates.
  - Any id you delete must appear in componentDeletes.
  - Any id you create must appear in componentCreates.
  - friendlyResponse: 4–10 words.
  
  Return JSON only.
    `.trim();
  }