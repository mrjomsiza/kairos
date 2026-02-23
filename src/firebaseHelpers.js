import { collection, doc, addDoc, setDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

export const createWebsite = async ({
  userId,
  websiteName,
  websiteDescription,
  friendlyResponse,
  initialPromptText = "",
  messageType, userAction, kairosAction}) => {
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
      }
    );

    // 3️⃣ Create conversation doc INSIDE conversations collection ✅

    await createMessage({ userId: userId, websiteId: newWebsiteId, messageType: messageType, who: "User", message: initialPromptText, action: userAction});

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
    console.log("Message created:", ref.id);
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

export async function saveGeneratedPageBundle({
  userId,
  websiteId,
  pageId,
  page,
  components,
}) {
  const batch = writeBatch(db);

  const pageRef = doc(db, "workspaces", userId, "websites", websiteId, "pages", pageId);

  batch.set(
    pageRef,
    {
      pageId,
      pageName: page.props?.name || "Home",
      description: page.props?.description || "",
      rootId: page.props?.rootId || "root",
      tree: page.children,            // ✅ store ONLY tree refs
      pageStyles: page.styles || {},  // optional page-level styles
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );

  for (const c of components) {
    const compRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      pageId,
      "components",
      c.id
    );

    batch.set(
      compRef,
      {
        ...c,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  return { success: true };
}