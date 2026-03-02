import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getComponentPatchFromAI, getEditPlanFromAI, getStructurePatchFromAI } from "../kairosFunctions";
import { generateComponentTree } from "../kairosFunctions";
import { getUserIntent } from "../prompts";
import { renderPageTree } from "../renderNode";
import { saveGeneratedPageBundle, createMessage, applyComponentUpdates, applyTreePatch } from "../firebaseHelpers";
import { normalizeTreeBundle } from "../kairosTreeBundle";
import { collection, doc, onSnapshot, orderBy, query, setDoc, serverTimestamp } from "firebase/firestore";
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
  const pageCompFixOnceRef = useRef(false);

  // Page state
  const [page, setPage] = useState(null);

  // ✅ components map: { [componentId]: {id,type,props,styles,stack?} }
  const [componentsById, setComponentsById] = useState({});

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

  function pickComponentsByIds(componentsById, ids = []) {
    const picked = [];
    for (const id of ids) {
      const c = componentsById?.[id];
      if (c) picked.push(c);
    }
    return picked;
  };

  const flattenTree = useCallback((nodes, out = []) => {
    if (!Array.isArray(nodes)) return out;
    for (const n of nodes) {
      out.push({ id: String(n.id), type: String(n.type) });
      if (Array.isArray(n.children)) flattenTree(n.children, out);
    }
    return out;
  }, []);

  // ✅ Generate page (stable callback with deps)
  const handleGeneratePage = useCallback(
    async ({ auto = false } = {}) => {
      if (!userId || !websiteId) return;

      try {
        setPage(null);
        setGenerating(true);

        console.log("Started creating a Component Tree.");

        const raw = await generateComponentTree({
          websiteName,
          websiteDescription: websiteSettings?.description || "",
          userRequest: websiteSettings?.description,
        });

        console.log("Here's raw data:\n", raw);
        
        // ✅ normalize -> returns: { page, tree, components }
        // - tree = page children refs only (no styles)
        // - components = array of component docs (id/type/props/styles/stack?)
        const bundle = normalizeTreeBundle(raw);
        // ✅ Ensure Page component doc exists (so renderer + defaults stay consistent)
        if (!bundle.components.some((c) => String(c?.id) === String(bundle?.page?.id || "home"))) {
          bundle.components.unshift({
            id: String(bundle?.page?.id || "home"),
            type: "Page",
            defaultsVersion: "v1",
            props: {},
            styles: bundle?.page?.styles || {}, // optional: mirror pageStyles
          });
        }


        // ✅ Save tree + components
        await saveGeneratedPageBundle({
          userId,
          websiteId,
          pageId: bundle?.page.id,
          page: bundle.page,
          tree: bundle.page.children,      // ✅ this is the nested structure you want
          components: bundle.components,
          isFirstWrite: true, // first time only
        });

        // ✅ Update local state immediately for rendering
        setPage({ ...bundle.page, id: "home", props: { ...(bundle.page.props || {}), pageId: "home" } }); // ✅ includes id, props.rootId, styles, children
        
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
    [userId, websiteId, websiteName, websiteSettings?.description]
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

        // Prefer storing the whole page object on the doc.
        // If you stored `tree` separately, rebuild page object here.
        const nextPage = {
          id: "home",
          type: "Page",
          props: {
            name: data.pageName || "Home",
            description: data.description || "",
            pageId: "home",
            rootId: data.rootId || "root",
          },
          styles: data.pageStyles || {},
          children: data.tree || [],
        };

        setPage(nextPage);

        // ✅ Back-compat fix: older sites may not have components/home (Page doc).
        // Create it once so renderer + defaults can work consistently.
        if (!pageCompFixOnceRef.current) {
          const pageCompRef = doc(
            db,
            "workspaces",
            userId,
            "websites",
            websiteId,
            "pages",
            "home",
            "components",
            "home"
          );

          // Only create if missing locally (components listener may not have loaded yet,
          // but this prevents repeated writes).
          if (!componentsById?.home) {
            pageCompFixOnceRef.current = true;

            setDoc(
              pageCompRef,
              {
                id: "home",
                type: "Page",
                defaultsVersion: data.pageDefaultsVersion || "v1",
                props: {},
                // Optional: mirror the pageStyles from the page doc
                styles: data.pageStyles && typeof data.pageStyles === "object" ? data.pageStyles : {},
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch((err) => {
              pageCompFixOnceRef.current = false; // allow retry if it failed
              console.error("Failed to backfill Page component doc:", err);
            });
          }
        }
      },
      (err) => console.error("pages/home listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId, maybeAutoGenerate, componentsById]);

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

  //components listener.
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
        console.log("components snapshot size:", snap.size);
        const next = {};
        snap.forEach((d) => {
          const data = d.data();
          if (!data?.type) return; // optional guard
          next[d.id] = { ...data, id: d.id }; // ✅ id can't be overwritten
        });
        setComponentsById(next);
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

  const handleEditWebsite = useCallback(async () => {
    clearInput();
    const text = prompt?.trim();
    if (!text) return;
    if (!userId || !websiteId) return;
    if (!page) throw new Error("No pageTree loaded yet");
    if (!componentsById) throw new Error("No components loaded yet");
  
    // 1) Build small context
    const treeSummary = flattenTree(page.children); // ✅ list of ids/types
    const pageContext = {
      pageId: "home",
      rootId: "root",
      treeSummary, // lightweight
    };
  
    // 2) Ask AI for an "edit plan" first (targets + editType)
    const planRaw = await getEditPlanFromAI({
      userRequest: text,
      pageContext,
    });
  
    const plan = typeof planRaw === "string" ? JSON.parse(planRaw) : planRaw;

    console.log(plan);
  
    // hard validation
    if (!plan?.editType) {
      await createMessage({
        userId,
        websiteId,
        messageType: "Edit",
        who: "Kairos",
        message: "Apologies, your message was not clear, please be more specific.",
        action: "Edit",
      });
      throw new Error("AI invalid: missing editType");
    }

    // 3) stylesOnly → fetch targeted full component docs and ask AI for patches
    if (plan.editType === "stylesOnly") {
      const targetIds = Array.isArray(plan.targets) ? plan.targets.map(String) : [];
  
      // If AI didn’t pick targets, fall back to “ask AI to choose from treeSummary”
      if (targetIds.length === 0) {
        await createMessage({
          userId,
          websiteId,
          messageType: "Edit",
          who: "Kairos",
          message: "Apologies, I could not find the component(s) you are referring to, please be more specific.",
          action: "Edit",
        });
        throw new Error("AI invalid: stylesOnly requires targets[]");
      }
  
      const targetComponents = pickComponentsByIds(componentsById, targetIds);
  
      const updatesRaw = await getComponentPatchFromAI({
        userRequest: text,
        treeSummary,
        targetComponents, // full docs so AI can patch correctly
      });
  
      const updates = typeof updatesRaw === "string" ? JSON.parse(updatesRaw) : updatesRaw;
  
      if (!Array.isArray(updates?.componentUpdates)) {
        throw new Error("AI invalid: missing componentUpdates[]");
      }
  
      await applyComponentUpdates({
        userId,
        websiteId,
        pageId: "home",
        componentUpdates: updates.componentUpdates,
      });
  
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: updates.friendlyResponse || "Done ✅ Updated your components.",
        action: "Edit",
      });

      return;
    }
  
    // 4) structure → load full tree + (optionally) relevant components and ask AI for a tree patch
    if (plan.editType === "structure") {
      // For structure changes, send the full tree (nested) + (optional) component summaries
      const structureRaw = await getStructurePatchFromAI({
        userRequest: text,
        page: page.children,    // full nested
        treeSummary,            // and summary
      });
  
      const structure = typeof structureRaw === "string" ? JSON.parse(structureRaw) : structureRaw;
  
      if (!structure?.treePatch) throw new Error("AI invalid: missing treePatch");
  
      await applyTreePatch({
        userId,
        websiteId,
        pageId: "home",
        currentTree: page,
        treePatch: structure.treePatch,
        componentCreates: structure.componentCreates || [],
        componentDeletes: structure.componentDeletes || [],
      });
  
      // optional component updates in same response
      if (Array.isArray(structure.componentUpdates) && structure.componentUpdates.length) {
        await applyComponentUpdates({
          userId,
          websiteId,
          pageId: "home",
          componentUpdates: structure.componentUpdates,
        });
      }
  
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: structure.friendlyResponse || "Done ✅ Updated your layout.",
        action: "Edit",
      });
  
      clearInput();
      return;
    }
  
    throw new Error(`Unknown editType: ${plan.editType}`);
  }, [prompt, userId, websiteId, page, componentsById, flattenTree]);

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

      else if (userIntent === "Changing website name") {
        console.log("User is changing the website name");
        console.log(friendlyResponse);
        clearInput();
        return;
      }

      else if (userIntent === "Regenerate Page Again") {
        handleGeneratePage({ auto: false });
      }

      else if (userIntent === "Editing website") {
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
  }, [prompt, userId, websiteId, userData?.name, handleEditWebsite, handleGeneratePage]);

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
          {page ? (
            !componentsById?.[String(page?.props?.rootId || "root")] ? (
              <div className="render-placeholder">
                <div className="render-placeholder-title">Loading page…</div>
                <div className="render-placeholder-subtitle">
                  Fetching components and styles.
                </div>

                <div className="render-skeleton">
                  <div className="sk-line" />
                  <div className="sk-block" />
                  <div className="sk-block" />
                  <div className="sk-line" />
                </div>
              </div>
            ) : (
              renderPageTree(page, componentsById)
            )
          ) : (
            <p>{generating ? "Generating..." : "No page yet."}</p>
          )}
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