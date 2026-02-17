import { collection, doc, addDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export const createWebsite = async ({
  userId,
  websiteName,
  websiteDescription,
  friendlyResponse,
  initialPromptText = "",
  conversationType = "setup",
}) => {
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

    // 2️⃣ Create websiteSettings/main
    await setDoc(
      doc(db, "workspaces", userId, "websites", newWebsiteId, "websiteSettings", "main"),
      {
        name: websiteName,
        description: websiteDescription,
        friendlyResponse: friendlyResponse || "",
        createdAt: now,
        updatedAt: now,
        updatedBy: userId,
      }
    );

    // 3️⃣ Create conversation doc INSIDE conversations collection ✅

    const conversationId = (conversationType || "setup").trim();

    // create conversation doc with fixed id
    await setDoc(
      doc(db, "workspaces", userId, "websites", newWebsiteId, "conversations", conversationId),
      {
        title: conversationId,
        conversationType: conversationId,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
        mode: conversationId,
      },
      { merge: true }
    );

    // 4️⃣ Add user message
    if (initialPromptText?.trim()) {
      await addDoc(
        collection(
          db,
          "workspaces",
          userId,
          "websites",
          newWebsiteId,
          "conversations",
          conversationId,
          "messages"
        ),
        {
          senderType: "user",
          senderId: userId,
          text: initialPromptText.trim(),
          createdAt: now,
          status: "final",
        }
      );
    }

    // 5️⃣ Add system message
    const finalText =
      (friendlyResponse ? friendlyResponse.trim() + "\n\n" : "") +
      `Website created.\nName: ${websiteName}\nDescription: ${websiteDescription}`;

      await addDoc(
        collection(
          db,
          "workspaces",
          userId,
          "websites",
          newWebsiteId,
          "conversations",
          conversationId,
          "messages"
        ),
        {
          senderType: "system",
          senderId: "Kairos",
          text: finalText,
          createdAt: now,
          status: "final",
        }
      );

    // 6️⃣ Add action log
    await addDoc(
      collection(db, "workspaces", userId, "websites", newWebsiteId, "actions"),
      {
        type: "website_created",
        createdBy: userId,
        createdAt: now,
        payload: {
          websiteName,
          websiteDescription,
          friendlyResponse: friendlyResponse || "",
        },
        source: {
          conversationId,
          conversationType,
        },
      }
    );

    return { success: true, newWebsiteId, conversationId };
  } catch (error) {
    console.error("createWebsite error:", error);
    return { success: false, error };
  }
};
