import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { generateComponentTree, getUserIntent } from "../kairosFunctions";
import { renderRefNode } from "../renderNode";
import { saveGeneratedPageBundle, createMessage, updateWebsitePage } from "../firebaseHelpers";
import { editWebsiteCommand } from "../kairosPageEditor";
import { normalizeTreeBundle } from "../kairosTreeBundle";

import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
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

  // Page state
  const [pageTree, setPageTree] = useState(null);

  // ✅ components map: { [componentId]: {id,type,props,styles,stack?} }
  const [componentsById, setComponentsById] = useState({});
  const [pageHtml, setPageHtml] = useState("");
  const [pageCss, setPageCss] = useState("");

  // Data
  const [websiteSettings, setWebsiteSettings] = useState(null);
  const [messages, setMessages] = useState([]);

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

  // ✅ Generate page (stable callback with deps)
  const handleGeneratePage = useCallback(
    async ({ auto = false } = {}) => {
      if (!userId || !websiteId) return;

      try {
        setGenerating(true);

        console.log("Started creating a Component Tree.");

        const raw = await generateComponentTree({
          websiteName,
          websiteDescription: websiteSettings?.description || "",
          userRequest: auto ? "Generate an initial one-page website" : prompt,
        });
        
        // ✅ normalize -> returns: { page, tree, components }
        // - tree = page children refs only (no styles)
        // - components = array of component docs (id/type/props/styles/stack?)
        const bundle = normalizeTreeBundle(raw);
        console.log("Here's the bundle:", bundle);
        
        // ✅ Save tree + components
        await saveGeneratedPageBundle({
          userId,
          websiteId,
          pageId: "home",
          page: bundle.page,              // page metadata (id/type/props/styles)
          tree: bundle.tree,              // page children refs only
          components: bundle.components,  // list of component docs
        });
        
        // ✅ Update local state immediately for rendering
        setPageTree(bundle.tree);
        console.log("Done creating a Component Tree.");
        
        // build map for renderer
        const map = {};
        for (const c of bundle.components) map[c.id] = c;
        setComponentsById(map);

        await createMessage({
          userId,
          websiteId,
          messageType: "edit",
          who: "Kairos",
          message: "Done ✅ I generated your first page. Tell me what to change.",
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
    [userId, websiteId, websiteName, websiteSettings?.description, prompt]
  );

  // ✅ Only auto-generate once if page doc is missing
  const maybeAutoGenerate = useCallback(
    ({ exists }) => {
      const isEmpty = !exists;

      if (!autoGenOnceRef.current && isEmpty) {
        autoGenOnceRef.current = true;
        handleGeneratePage({ auto: true });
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
        // ✅ assuming you store tree refs on the page doc as `tree`
        setPageTree(Array.isArray(data.tree) ? data.tree : null);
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

  useEffect(() => {
    if (!userId || !websiteId) return;
  
    const compsCol = collection(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "pages",
      "home",
      "components"
    );
  
    const unsub = onSnapshot(
      compsCol,
      (snap) => {
        const map = {};
        snap.forEach((d) => {
          map[d.id] = { id: d.id, ...d.data() };
        });
        setComponentsById(map);
      },
      (err) => console.error("components listener error:", err)
    );
  
    return () => unsub();
  }, [userId, websiteId]);

  // Auth redirect
  useEffect(() => {
    if (currentUser === undefined) return;
    if (currentUser === null) navigate("/");
  }, [currentUser, navigate]);

  // ✅ Website settings listener (IMPORTANT: match your Firestore doc ID)
  useEffect(() => {
    if (!userId || !websiteId) return;

    const settingsRef = doc(db, "workspaces", userId, "websites", websiteId, "websiteSettings", "main");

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

  const handleEditWebsite = useCallback(async () => {
    const instruction = prompt?.trim();
    if (!instruction) return;
    if (!userId || !websiteId) return;

    setGenerating(true);

    try {
      // Save user message
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "User",
        message: instruction,
        action: "Edit",
      });

      // Call AI with current HTML/CSS
      const res = await editWebsiteCommand({
        instruction,
        currentHtml: pageHtml,
        currentCss: pageCss,
        websiteName: websiteName || "Website",
      });

      // Save updated HTML/CSS (if you’re using these fields)
      const upd = await updateWebsitePage({
        userId,
        websiteId,
        pageId: "home",
        html: res.html,
        css: res.css,
      });

      if (!upd.success) throw upd.error;

      // Update local state immediately
      setPageHtml(res.html);
      setPageCss(res.css);

      // Kairos response
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: res.friendlyResponse || "Done ✅ I updated your website.",
        action: "Edit",
      });

      clearInput();
    } catch (error) {
      console.error("handleEditWebsite error:", error);

      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: "Sorry — I couldn’t apply that change right now. Please try again.",
        action: "Error",
      });
    } finally {
      setGenerating(false);
    }
  }, [prompt, userId, websiteId, pageHtml, pageCss, websiteName]);

  // Decide intent (Edit vs Settings etc)
  const detectUserIntent = useCallback(async () => {
    const text = prompt?.trim();
    if (!text) return;
    if (!userId || !websiteId) return;

    setGenerating(true);

    try {
      const meta = await getUserIntent(text, userData?.name);
      const safeMeta = typeof meta === "string" ? JSON.parse(meta) : meta;

      const userIntent = safeMeta.userIntent;
      const friendlyResponse = safeMeta.friendlyResponse?.trim() || "Kairos can't do that yet";

      if (userIntent === "Changing website description") {
        console.log("User is changing website description");
        console.log(friendlyResponse);
        clearInput();
        return;
      }

      if (userIntent === "Changing website name") {
        console.log("User is changing the website name");
        console.log(friendlyResponse);
        clearInput();
        return;
      }

      if (userIntent === "Editing website") {
        // ✅ IMPORTANT: await so generating doesn’t turn off too early
        await handleEditWebsite();
        return;
      }

      // default fallback
      console.log("Intent:", userIntent);
      console.log(friendlyResponse);
      clearInput();
    } catch (error) {
      console.error("[detectUserIntent] AI ERROR:", error);
    } finally {
      setGenerating(false);
    }
  }, [prompt, userId, websiteId, userData?.name, handleEditWebsite]);

  return (
    <main className="editor-root">
      {/* Sticky top bar (mobile) */}
      <header className="editor-topbar">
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
            {/* Mobile last-message preview (CSS shows only on mobile) */}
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
          {Array.isArray(pageTree)
            ? pageTree.map((n) => renderRefNode(n, componentsById))
            : <p>{generating ? "Generating..." : "No page yet."}</p>}
        </div>
      </section>

      {/* Mobile chatbar (CSS shows only on mobile) */}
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