import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";

// ✅ UPDATED IMPORTS (whole-page HTML/CSS)
import {
  generateFullPageHtmlCssFromAI,
  editFullPageHtmlCssFromAI,
  getUserIntent,
  updateWebsiteMeta,
} from "../kairosFunctions";

import { renderPageTree } from "../renderNode";

// (kept imports to avoid breaking, even if unused now)
import {
  createMessage,
} from "../firebaseHelpers";

import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { FaHome, FaComments, FaCog, FaPaperPlane, FaTimesCircle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import "./KairosEditor.css";

const KairosEditor = () => {
  const { currentUser, userData } = useAuth();
  const navigate = useNavigate();
  const { websiteId } = useParams();

  const userId = currentUser?.uid;

  // UI state
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);

  // ✅ Separate refs for desktop panel textarea vs mobile chatbar textarea
  const leftTextareaRef = useRef(null);
  const mobileTextareaRef = useRef(null);

  const chatScrollRef = useRef(null);
  const autoGenOnceRef = useRef(false);

  // Page state (NOW: whole-page html/css)
  const [page, setPage] = useState(null);

  // Data
  const [websiteSettings, setWebsiteSettings] = useState(null);
  const [messages, setMessages] = useState([]);

  // NEW: selected component to enable cheaper edits (kept, but not used in full-page mode)
  const [selectedComponentId, setSelectedComponentId] = useState(null);

  // NEW: keep preview iframe ref (for click-to-select later)
  const previewIframeRef = useRef(null);

  // Derived
  const websiteName = useMemo(() => {
    return websiteSettings?.name || "Untitled Website";
  }, [websiteSettings]);

  const autoResizeTextarea = (el) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  const clearInput = () => {
    setPrompt("");
    if (leftTextareaRef.current) leftTextareaRef.current.style.height = "auto";
    if (mobileTextareaRef.current) mobileTextareaRef.current.style.height = "auto";
  };

  const flattenTree = useCallback((nodes, out = []) => {
    if (!Array.isArray(nodes)) return out;
    for (const n of nodes) {
      out.push({ id: String(n.id), type: String(n.type) });
      if (Array.isArray(n.children)) flattenTree(n.children, out);
    }
    return out;
  }, []);

  // ✅ UPDATED: Generate whole page HTML/CSS (simple mode)
  const handleGeneratePage = useCallback(
    async ({ auto = false } = {}, userIntent ) => {
      if (!userId || !websiteId) return;

      try {
        setPage(null);
        setGenerating(true);

        // 1) Ask AI for FULL PAGE html/css
        const raw = await generateFullPageHtmlCssFromAI({
          websiteName,
          websiteDescription: websiteSettings?.description || "",
          userRequest: websiteSettings?.description || "",
          userId,
          websiteId,
          action: userIntent,
        });

        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

        const html = typeof parsed?.html === "string" ? parsed.html : "";
        const css = typeof parsed?.css === "string" ? parsed.css : "";

        if (!html) throw new Error("AI invalid: missing html");

        // 2) Save to /pages/home (single doc fields)
        const pageRef = doc(db, "workspaces", userId, "websites", websiteId, "pages", "home");
        await setDoc(
          pageRef,
          {
            pageId: "home",
            html,
            css,
            updatedAt: serverTimestamp(),
            createdAt: serverTimestamp(), // only for first write (good enough here)
          },
          { merge: true }
        );

        // 3) Update local state
        setPage({ id: "home", html, css });

        await createMessage({
          userId,
          websiteId,
          messageType: "edit",
          who: "Kairos",
          message: "Done ✅ I generated your page. Tell me what to change.",
          action: "Generate",
        });
      } catch (e) {
        console.error("handleGeneratePage error:", e);

        await createMessage({
          userId,
          websiteId,
          messageType: "edit",
          who: "Kairos",
          message: "Sorry — I couldn’t generate the page. Please try again.",
          action: "Error",
        });
      } finally {
        setGenerating(false);
        clearInput();
      }
    },
    [userId, websiteId, websiteName, websiteSettings?.description]
  );

  const maybeAutoGenerate = useCallback(
    ({ exists }) => {
      const isEmpty = !exists;
      if (!autoGenOnceRef.current && isEmpty) {
        autoGenOnceRef.current = true;
        handleGeneratePage({ auto: true });
        return;
      }
    },
    [handleGeneratePage]
  );

  // Listen for /pages/home existence (auto-generate if missing)
  useEffect(() => {
    if (!userId || !websiteId) return;

    const pageRef = doc(db, "workspaces", userId, "websites", websiteId, "pages", "home");

    const unsub = onSnapshot(
      pageRef,
      (snap) => {
        if (!snap.exists()) {
          maybeAutoGenerate({ exists: false });
          return;
        }

        maybeAutoGenerate({ exists: true });

        const data = snap.data() || {};

        // ✅ Simple mode: page doc holds html/css directly
        setPage({
          id: "home",
          html: data.html || "",
          css: data.css || "",
        });
      },
      (err) => console.error("pages/home listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId, maybeAutoGenerate]);

  // Close drawers on desktop resize
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setLeftOpen(false);
        setRightOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Auth redirect
  useEffect(() => {
    if (currentUser === undefined) return;
    if (currentUser === null) navigate("/");
  }, [currentUser, navigate]);

  // Website settings listener
  useEffect(() => {
    if (!userId || !websiteId) return;

    const settingsRef = doc(db, "workspaces", userId, "websites", websiteId, "websiteSettings", "general");

    const unsub = onSnapshot(
      settingsRef,
      (snap) => setWebsiteSettings(snap.exists() ? snap.data() : null),
      (err) => console.error("websiteSettings listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId]);

  // Messages listener
  useEffect(() => {
    if (!userId || !websiteId) return;

    const msgCol = collection(db, "workspaces", userId, "websites", websiteId, "messages");
    const q = query(msgCol, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error("messages listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId]);

  // Scroll chat to bottom when messages change
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    function onMessage(e) {
      const iframeWin = previewIframeRef.current?.contentWindow;
      if (iframeWin && e.source !== iframeWin) return;

      if (e?.data?.type === "KAIROS_SELECT" && e.data.componentId) {
        setSelectedComponentId(String(e.data.componentId));
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // ✅ UPDATED: Edit WHOLE page HTML/CSS (simple mode)
  const handleEditWebsite = useCallback(async ({ userIntent }) => {
    const text = prompt?.trim();
    if (!text) return;
    if (!userId || !websiteId) return;
    if (!page?.html) throw new Error("No page HTML loaded yet");

    clearInput();
    setGenerating(true);

    try {
      const raw = await editFullPageHtmlCssFromAI({
        userRequest: text,
        currentHtml: page.html,
        currentCss: page.css || "",
        userId,
        websiteId,
        action: userIntent,
      });

      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

      const nextHtml = typeof parsed?.html === "string" ? parsed.html : "";
      const nextCss = typeof parsed?.css === "string" ? parsed.css : "";

      if (!nextHtml) throw new Error("AI invalid: missing html");

      // Save to /pages/home
      const pageRef = doc(db, "workspaces", userId, "websites", websiteId, "pages", "home");
      await setDoc(
        pageRef,
        {
          html: nextHtml,
          css: nextCss,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Update local state
      setPage({ id: "home", html: nextHtml, css: nextCss });

      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: "Done ✅ Updated your page.",
        action: "Edit",
      });

      // (optional) clear selection since we’re not doing component edits
      setSelectedComponentId(null);
    } catch (e) {
      console.error("handleEditWebsite error:", e);
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: "Sorry — I couldn’t apply that edit.",
        action: "EditError",
      });
    } finally {
      setGenerating(false);
    }
  }, [prompt, userId, websiteId, page]);

  // Decide intent (Edit vs Settings etc)
  const detectUserIntent = useCallback(async () => {
    const text = prompt?.trim();
    if (!text) return;
    if (!userId || !websiteId) return;

    setGenerating(true);

    try {
      await createMessage({
        userId,
        websiteId,
        messageType: "Edit",
        who: "User",
        message: text || "",
        action: text || "Edit",
      });

      const userMessage = text.trim();
      const chattingName = (userData?.name || "There").trim();

      console.log("getUserIntent inputs:", { userMessage, chattingName });

      const meta = await getUserIntent({userMessage, chattingName, userId, websiteId});
      const safeMeta = typeof meta === "string" ? JSON.parse(meta) : meta;

      const userIntent = safeMeta.userIntent;
      const friendlyResponse = safeMeta.friendlyResponse?.trim() || "Kairos can't do that yet";

      if (userIntent === "Changing website meta") {
        const updateData = await updateWebsiteMeta({currentWebsiteName: websiteName, currentWebsiteDescription: websiteSettings?.description || "", userMessage, chattingName, userId, websiteId, action: userIntent})
        const safeUpdateData = typeof updateData === "string" ? JSON.parse(updateData) : updateData;
        const updateFriendlyResponse = safeUpdateData.friendlyResponse?.trim() || "Done ✅ I updated your description.";
        const newName = safeUpdateData.newWebsiteName || websiteName;
        const newDescription = safeUpdateData.newWebsiteDescription || websiteSettings?.description;

        await setDoc(
          doc(db, "workspaces", userId, "websites", websiteId, "websiteSettings", "general"),
          {
            name: newName,
            description: newDescription,
            updateAt: serverTimestamp(),
          }
        );

        await createMessage({
          userId,
          websiteId,
          messageType: "Edit",
          who: "Kairos",
          message: updateFriendlyResponse,
          action: "Edit",
        });

        clearInput();
        return;
      } 
      
      else if (userIntent === "Regenerate Page Again") {
        handleGeneratePage({ auto: false, userIntent });
        console.log("userIntent: ", userIntent);
      } 
      
      else if (userIntent === "Editing website") {
        await handleEditWebsite({ userIntent });
        return;
      }

      else (
        await createMessage({
          userId,
          websiteId,
          messageType: "Edit",
          who: "Kairos",
          message: "Sorry, Kairos can't do that yet.",
          action: "Edit",
        })
      )

      console.log("Intent:", userIntent);
      console.log(friendlyResponse);
      clearInput();
    } catch (error) {
      console.error("[detectUserIntent] AI ERROR:", error);
    } finally {
      setGenerating(false);
    }
  }, [prompt, userId, websiteId, userData?.name, websiteName, websiteSettings?.description, handleEditWebsite, handleGeneratePage]);

  return (
    <main className="editor-root">
      {/* Sticky top bar (mobile) */}
      <header className="editor-topbar">
        {selectedComponentId && (
          <div className="editor-selected">
            Selected: <strong>{selectedComponentId}</strong>
            <button onClick={() => setSelectedComponentId(null)} className="editor-clear-selected">
              Clear
            </button>
          </div>
        )}

        <button
          className="editor-topbtn"
          onClick={() => {
            setLeftOpen(true);
            setRightOpen(false);
          }}
          aria-label="Open conversations"
        >
          <FaComments />
        </button>

        <button className="editor-topbtn" onClick={() => navigate("/workspace")} aria-label="Back to Workspaces">
          <FaHome />
        </button>

        <div className="editor-title">
          <span className="editor-title-text">{websiteName}</span>
        </div>

        <button
          className="editor-topbtn"
          onClick={() => {
            setRightOpen(true);
            setLeftOpen(false);
          }}
          aria-label="Open settings"
        >
          <FaCog />
        </button>
      </header>

      {/* Mobile overlays */}
      {leftOpen && <div className="editor-overlay" onClick={() => setLeftOpen(false)} />}
      {rightOpen && <div className="editor-overlay" onClick={() => setRightOpen(false)} />}

      {/* LEFT: Conversations */}
      <aside className={`editor-left ${leftOpen ? "open" : ""}`}>
        <div className="panel-glass">
          <div className="panel-header">
            <h3>Conversations</h3>

            <button
              className="panel-home"
              onClick={() => navigate("/workspace")}
              aria-label="Back to Workspaces"
              title="Back"
            >
              <FaHome />
            </button>

            <FaTimesCircle className="panel-close" onClick={() => setLeftOpen(false)} />
          </div>

          <div className="panel-body">
            <div className="chat-viewer" ref={chatScrollRef}>
              {messages.length === 0 ? (
                <p className="muted">No messages yet.</p>
              ) : (
                messages.map((m) => {
                  const isUser =
                    (m.senderType && m.senderType.toLowerCase() === "user") ||
                    (m.sender && m.sender.toLowerCase() === "user") ||
                    (m.who && m.who.toLowerCase() === "user");

                  const ts = m.createdAt?.toDate ? m.createdAt.toDate() : null;

                  const timeLabel = ts
                    ? ts.toLocaleString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";

                  return (
                    <div key={m.id} className={`chat-row ${isUser ? "is-user" : "is-ai"}`}>
                      <div className={`chat-bubble ${isUser ? "bubble-user" : "bubble-ai"}`}>
                        <div className="chat-msg-text">{m.message || m.text}</div>
                        <div className="chat-msg-time">{timeLabel}</div>
                      </div>
                    </div>
                  );
                })
              )}

              {generating && (
                <div className="chat-row is-ai">
                  <div className="chat-working">
                    <span className="dot" />
                    <span className="dot" />
                    <span className="dot" />
                    <span className="chat-working-text">Kairos is working…</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="panel-footer">
            {messages?.length > 0 && (
              <div className="mobile-last-msg">
                <div className="mobile-last-msg-label">
                  {(() => {
                    const last = messages[messages.length - 1];
                    const isUser =
                      (last.senderType && last.senderType.toLowerCase() === "user") ||
                      (last.sender && last.sender.toLowerCase() === "user") ||
                      (last.who && last.who.toLowerCase() === "user");
                    return isUser ? "You" : "Kairos";
                  })()}
                </div>

                <div className="mobile-last-msg-text">
                  {(() => {
                    const last = messages[messages.length - 1];
                    return (last.message || last.text || "").toString();
                  })()}
                </div>

                {generating && <div className="mobile-last-msg-working">Kairos is working…</div>}
              </div>
            )}

            <div className="chatbox">
              <textarea
                ref={leftTextareaRef}
                className="chatbox-input"
                rows={1}
                placeholder="Text to edit..."
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  autoResizeTextarea(e.target);
                }}
                onInput={(e) => autoResizeTextarea(e.target)}
                disabled={generating}
              />
              <button className="chatbox-send" onClick={detectUserIntent} aria-label="Send" disabled={generating}>
                <FaPaperPlane />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER: Renderer */}
      <section className="editor-center">
        <div className="renderer-shell">
          {page ? (
              renderPageTree(page, { iframeRef: previewIframeRef })
          ) : (
            <>
            {generating ? (
              <div className="render-placeholder">
                <div className="render-placeholder-title">Generating your {websiteName}…</div>
                <div className="render-placeholder-subtitle">You will be up and running soon...</div>
              </div>
            ) 
              : <p>No page yet</p>}
            </>
          )}
        </div>
      </section>

      {/* Mobile chatbar */}
      <div className="mobile-chatbar">
        <div className="chatbox">
          <textarea
            ref={mobileTextareaRef}
            className="chatbox-input"
            rows={1}
            placeholder="Text to edit..."
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              autoResizeTextarea(e.target);
            }}
            onInput={(e) => autoResizeTextarea(e.target)}
            disabled={generating}
          />
          <button className="chatbox-send" onClick={detectUserIntent} aria-label="Send" disabled={generating}>
            <FaPaperPlane />
          </button>
        </div>
      </div>

      {/* RIGHT: Settings */}
      <aside className={`editor-right ${rightOpen ? "open" : ""}`}>
        <div className="panel-glass">
          <div className="panel-header">
            <h3>Settings</h3>
            {selectedComponentId && (
              <div className="editor-selected">
                Selected: <strong>{selectedComponentId}</strong>
                <button onClick={() => setSelectedComponentId(null)} className="editor-clear-selected">
                  Clear
                </button>
              </div>
            )}
            <FaTimesCircle className="panel-close" onClick={() => setRightOpen(false)} />
          </div>

          <div className="panel-body">
            <div className="settings-card">
              <h4>Website</h4>
              <div className="kv">
                <span>Name</span>
                <span className="kv-value">{websiteName}</span>
              </div>
              <div className="kv">
                <span>Status</span>
                <span className="kv-value pill small">Draft</span>
              </div>
            </div>

            <div className="settings-card">
              <h4>Publishing</h4>
              <p className="muted">Next: connect domain, publish, and manage versions here.</p>

              <button className="primary-btn" onClick={() => alert("Publish coming next")}>
                Publish
              </button>

              <button className="ghost-btn" onClick={() => alert("Preview coming next")}>
                Preview link
              </button>
            </div>

            <div className="settings-card">
              <h4>Editor</h4>
              <div className="kv">
                <span>Canvas</span>
                <span className="kv-value">Desktop</span>
              </div>
              <div className="kv">
                <span>Autosave</span>
                <span className="kv-value pill small">On</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </main>
  );
};

export default KairosEditor;