import { collection, doc, addDoc, setDoc, serverTimestamp, writeBatch, deleteField } from "firebase/firestore";
import { db } from "./firebase";
import { getLatestDefaultsVersion } from "./DefaultResolve";
import {
  stripTreeNode,
  validateTree,
  cloneTree,
  findNodeWithParent,
  removeNodeById,
  insertNode,
  moveNode,
} from "./firebaseTreeHelpers";

export const createWebsite = async ({
  userId,
  websiteName,
  websiteDescription,
  friendlyResponse,
  websiteDesc,
  messageType, userAction, kairosAction}) => {

  const message = websiteDesc || "No message received";
  try {
    const now = serverTimestamp();

    // 1️⃣ Create website document
    const websiteRef = await addDoc(
      collection(db, "workspaces", userId, "websites"),
      {
        ownerId: userId,
        createdBy: userId,
        status: "active",
        name: websiteName,
        description: websiteDescription,
        friendlyResponse: friendlyResponse || "",
        createdAt: now,
        updatedAt: now,
      }
    );

    const newWebsiteId = websiteRef.id;

    // 2️⃣ Create websiteSettings/general
    await setDoc(
      doc(db, "workspaces", userId, "websites", newWebsiteId, "websiteSettings", "general"),
      {
        name: websiteName,
        description: websiteDescription,
        createdAt: now,
        updatedAt: now,
        updatedBy: userId,
        customDomain: "",
        favicon: "",
        previewDomain: "",
        status: "draft",
        websiteId: newWebsiteId,
        workspaceId: userId,
        firstUserMessage: message,
      }
    );

    // 3️⃣ Create conversation doc INSIDE conversations collection ✅

    await createMessage({ userId: userId, websiteId: newWebsiteId, messageType: messageType, who: "User", message: message, action: userAction});

    await createMessage({ userId: userId, websiteId: newWebsiteId, messageType: messageType, who: "Kairos", message: friendlyResponse, action: kairosAction});

    return { success: true, newWebsiteId };

  } catch (error) {
    console.error("createWebsite error:", error);
    return { success: false, error };
  }
};


export const createMessage = async ({ userId, websiteId, messageType, who, message, action }) => {
  try {
    const payload = {
      messageType: messageType || "general",
      sender: who,
      senderId: who === "Kairos" ? "Kairos" : userId,
      createdBy: who === "Kairos" ? "Kairos" : userId,
      message: message?.trim() || "",
      action: action,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const ref = await addDoc(
      collection(db, "workspaces", userId, "websites", websiteId, "messages"),
      payload
    );
    console.log("Message created:", ref.sender, ref.id);
    return { success: true, messageId: ref.id };
  } catch (error) {
    console.log("Message Create", error);
    return { success: false, error };
  }
};

export const createNewWebsitePage = async ({ userId, websiteId, pageId = "home", pageTitle, html, css }) => {
  try {
    const ref = doc(db, "workspaces", userId, "websites", websiteId, "pages", pageId);

    await setDoc(
      ref,
      {
        pageId,
        pageTitle,
        html,
        css,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(), // fine for now; later you can only set on create
      },
      { merge: true }
    );

    return { success: true, pageId };
  } catch (error) {
    console.error("saveGeneratedPage error:", error);
    return { success: false, error };
  }
};

export const updateWebsitePage = async ({ userId, websiteId, pageId = "home", html, css }) => {
  try {
    const ref = doc(db, "workspaces", userId, "websites", websiteId, "pages", pageId);

    await setDoc(
      ref,
      {
        html,
        css,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { success: true };
  } catch (error) {
    console.error("updatePage error:", error);
    return { success: false, error };
  }
};

/**
 * Saves the generated page tree into:
 * workspaces/{userId}/websites/{websiteId}/pages/{pageId}
 */
export async function saveGeneratedPage({
  userId,
  websiteId,
  pageId = "home",
  pageName = "Home",
  pageDescription = "",
  tree, // Page node
}) {
  if (!userId || !websiteId) throw new Error("Missing userId or websiteId");
  if (!tree) throw new Error("Missing tree");

  console.log(tree);

  const ref = doc(db, "workspaces", userId, "websites", websiteId, "pages", pageId);

  try{
    await setDoc(
      ref,
      {
        name: pageName,
        description: pageDescription,
        pageId: pageId,
        rootId: tree.id || "root",
        tree: tree || null,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(), // ok for first-time; later you can switch to merge logic
      },
      { merge: true }
    );
  } catch (error) {
    console.error("saveGeneratedPage error:", error);
    return { success: false, error };
  }
  return { success: true, pageId };
}



const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

/**
 * Save generated page bundle (Option A)
 * - Page doc stores: tree + pageStyles (AI only)
 * - Components collection stores: props/styles/stack (AI only) + defaultsVersion
 * - Defaults are merged at render-time
 */
export async function saveGeneratedPageBundle({
  userId,
  websiteId,
  pageId,
  page,
  tree,                // ✅ nested tree structure
  components,          // ✅ flat list
  pageDefaultsVersion, // optional: version marker for Page defaults
  isFirstWrite = false // ✅ prevents overwriting createdAt every time
}) {
  if (!userId || !websiteId || !pageId) {
    throw new Error("saveGeneratedPageBundle: missing userId/websiteId/pageId");
  }

  const batch = writeBatch(db);

  const pageRef = doc(
    db,
    "workspaces",
    userId,
    "websites",
    websiteId,
    "pages",
    pageId
  );

  const now = serverTimestamp();

  // ✅ Page-level defaults version (optional)
  const resolvedPageDefaultsVersion =
    pageDefaultsVersion ||
    page?.defaultsVersion ||
    getLatestDefaultsVersion?.("Page") ||
    "v1";

  const pagePayload = {
    pageId,
    pageName: page?.props?.name || "Home",
    description: page?.props?.description || "",
    rootId: page?.props?.rootId || "root",

    // ✅ store the nested tree exactly (children structure preserved)
    tree: Array.isArray(tree) ? tree : [],

    // ✅ store AI page styles only (defaults apply at render)
    pageStyles: isObj(page?.styles) ? page.styles : {},

    // optional marker
    pageDefaultsVersion: resolvedPageDefaultsVersion,

    updatedAt: now,
    ...(isFirstWrite ? { createdAt: now } : {}), // ✅ don't overwrite createdAt on regen
  };

  batch.set(pageRef, pagePayload, { merge: true });

  // ✅ Force-create required component docs so renderer always finds them
  const safeComponents = Array.isArray(components) ? [...components] : [];

  // Ensure Page component doc exists (id = pageId, type = "Page")
  if (!safeComponents.some((c) => String(c?.id) === String(pageId))) {
    safeComponents.unshift({
      id: String(pageId),
      type: "Page",
      defaultsVersion: resolvedPageDefaultsVersion,
      props: {},
      styles: isObj(page?.styles) ? page.styles : {}, // mirror pageStyles if you want
    });
  }

  // Ensure root component doc exists (id = rootId)
  const rootId = String(page?.props?.rootId || "root");
  if (!safeComponents.some((c) => String(c?.id) === rootId)) {
    // Minimal safe default: root as Column
    safeComponents.push({
      id: rootId,
      type: "Column",
      defaultsVersion: getLatestDefaultsVersion?.("Column") || "v1",
      props: {},
      styles: {},
    });
  }

  // ✅ Components: store only the fields you actually need
  for (const c of safeComponents) {
    const id = String(c?.id || "");
    const type = String(c?.type || "");
    if (!id || !type) continue;

    const compRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      pageId,
      "components",
      id
    );

    const defaultsVersion =
      c?.defaultsVersion ||
      getLatestDefaultsVersion?.(type) ||
      "v1";

    const compPayload = {
      id,
      type,
      defaultsVersion,

      // ✅ AI overrides only (renderer merges defaults)
      props: isObj(c?.props) ? c.props : {},
      styles: isObj(c?.styles) ? c.styles : {},

      // ✅ stack is optional
      ...(isObj(c?.stack) ? { stack: c.stack } : {}),

      updatedAt: now,
      ...(isFirstWrite ? { createdAt: now } : {}),
    };

    batch.set(compRef, compPayload, { merge: true });
  }

  await batch.commit();
  return { success: true };
}

function toDotUpdates(prefix, obj) {
  const out = {};
  if (!isObj(obj)) return out;

  for (const [k, v] of Object.entries(obj)) {
    const key = `${prefix}.${k}`;
    // We keep this shallow to avoid deep nesting surprises
    out[key] = v;
  }
  return out;
}

export async function applyComponentUpdates({
  userId,
  websiteId,
  pageId,
  componentUpdates,
}) {
  if (!userId || !websiteId || !pageId) throw new Error("applyComponentUpdates: missing ids");
  if (!Array.isArray(componentUpdates) || componentUpdates.length === 0) return { success: true };

  const batch = writeBatch(db);

  for (const u of componentUpdates) {
    const id = String(u?.id || "");
    if (!id) continue;

    const compRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      pageId,
      "components",
      id
    );

    const updates = {
      ...toDotUpdates("props", u.propsPatch),
      ...toDotUpdates("styles", u.stylesPatch),
      ...toDotUpdates("stack", u.stackPatch),
      updatedAt: serverTimestamp(),
    };

    // removals
    const removeProps = Array.isArray(u.removeProps) ? u.removeProps : [];
    const removeStyles = Array.isArray(u.removeStyles) ? u.removeStyles : [];
    const removeStack = Array.isArray(u.removeStack) ? u.removeStack : [];

    for (const k of removeProps) updates[`props.${k}`] = deleteField();
    for (const k of removeStyles) updates[`styles.${k}`] = deleteField();
    for (const k of removeStack) updates[`stack.${k}`] = deleteField();

    batch.update(compRef, updates);
  }

  await batch.commit();
  return { success: true };
}

export async function applyTreePatch({
  userId,
  websiteId,
  pageId,
  currentTree,
  treePatch,
  componentCreates = [],
  componentDeletes = [],
}) {
  if (!userId || !websiteId || !pageId) throw new Error("applyTreePatch: missing ids");
  if (!treePatch?.op) throw new Error("applyTreePatch: missing op");

  const op = String(treePatch.op);
  const payload = treePatch.payload || {};
  const nextTree = cloneTree(currentTree);

  let finalTree = nextTree;

  if (op === "replaceTree") {
    const incoming = Array.isArray(payload.tree) ? payload.tree.map(stripTreeNode) : [];
    validateTree(incoming);

    // root enforcement
    const root = incoming.find((n) => String(n.id) === "root");
    if (!root) throw new Error('replaceTree: missing root node id="root"');
    if (String(root.type) !== "Column") throw new Error('replaceTree: root.type must be "Column"');

    finalTree = incoming;
  } else if (op === "insertNode") {
    const node = stripTreeNode(payload.node);
    validateTree([node]);
    finalTree = insertNode(finalTree, payload.parentId, payload.index, node);
  } else if (op === "removeNode") {
    finalTree = removeNodeById(finalTree, payload.id);
  } else if (op === "moveNode") {
    finalTree = moveNode(finalTree, payload.id, payload.newParentId, payload.newIndex);
  } else if (op === "updateNodeType") {
    const found = findNodeWithParent(finalTree, payload.id);
    if (!found?.node) throw new Error(`updateNodeType: id not found "${payload.id}"`);
    found.node.type = String(payload.newType);
    validateTree(finalTree);
  } else {
    throw new Error(`applyTreePatch: unsupported op "${op}"`);
  }

  // ✅ validate final tree after any op
  validateTree(finalTree);

  // ✅ Write batch: update page tree + optional create/delete component docs
  const batch = writeBatch(db);

  const pageRef = doc(
    db,
    "workspaces",
    userId,
    "websites",
    websiteId,
    "pages",
    pageId
  );

  batch.set(
    pageRef,
    {
      tree: finalTree,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  // Create new component docs if provided
  for (const c of componentCreates || []) {
    const id = String(c?.id || "");
    const type = String(c?.type || "");
    if (!id || !type) continue;

    const compRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      pageId,
      "components",
      id
    );

    batch.set(
      compRef,
      {
        id,
        type,
        defaultsVersion: c.defaultsVersion || "v1",
        props: isObj(c.props) ? c.props : {},
        styles: isObj(c.styles) ? c.styles : {},
        ...(isObj(c.stack) ? { stack: c.stack } : {}),
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  // Delete component docs if provided
  for (const idRaw of componentDeletes || []) {
    const id = String(idRaw || "");
    if (!id) continue;

    const compRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      pageId,
      "components",
      id
    );

    batch.delete(compRef);
  }

  await batch.commit();
  return { success: true, tree: finalTree };
}