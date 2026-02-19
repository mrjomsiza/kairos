import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { generateOnePage } from "../pageGenerator";
import { saveGeneratedPage, createMessage, updateWebsitePage } from "../firebaseHelpers";
import HtmlPreview from "../components/HtmlPreview";
import { editWebsiteCommand } from "../kairosPageEditor";
import {collection,doc,onSnapshot,orderBy,query} from "firebase/firestore";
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
  const [leftOpen, setLeftOpen] = useState(false);   // mobile drawer
  const [rightOpen, setRightOpen] = useState(false); // mobile drawer
  const [prompt, setPrompt] = useState("");
  const textareaRef = useRef(null);
  const chatScrollRef = useRef(null);
  const [pageHtml, setPageHtml] = useState("");
  const [pageCss, setPageCss] = useState("");
  const [generating, setGenerating] = useState(false);

  // Data
  const [websiteSettings, setWebsiteSettings] = useState(null);
  const [messages, setMessages] = useState([]);

  // ✅ Put it HERE (inside the component)
  const autoGenOnceRef = useRef(false);

  const maybeAutoGenerate = ({ html, css }) => {
    const isEmpty = !html?.trim() || !css?.trim();

    if (!autoGenOnceRef.current && isEmpty) {
      autoGenOnceRef.current = true;
      handleGeneratePage({ auto: true });
    }
  };

  const handleChatSend = async () => {
    const isEmpty = !pageHtml?.trim() || !pageCss?.trim();
    if (isEmpty) return handleGeneratePage({ auto: false });
    return handleEditWebsite();
  };

  // Derived
  const websiteName = useMemo(() => {
    return (
      websiteSettings?.name ||
      "Untitled Website"
    );
  }, [websiteSettings]);

  const autoResizeTextarea = (el) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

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

  // Load webSettings (you used "websiteSettings/main" in your createWebsite)
  useEffect(() => {
    if (!userId || !websiteId) return;

    const settingsRef = doc(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "websiteSettings",
      "general"
    );

    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        setWebsiteSettings(snap.exists() ? snap.data() : null);
      },
      (err) => console.error("webSettings listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId]);

  // Load messages for active conversation
  useEffect(() => {
    if (!userId || !websiteId) return;

    const msgCol = collection(db,"workspaces",userId,"websites",websiteId,"messages");

    const q = query(msgCol, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("messages listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight; // jump to bottom on new messages
  }, [messages]);

  useEffect(() => {
    if (!userId || !websiteId) return;
  
    const pageRef = doc(db, "workspaces", userId, "websites", websiteId, "pages", "home");
  
    const unsub = onSnapshot(
      pageRef,
      async (snap) => {
        if (!snap.exists()) {
          // page doc doesn’t exist yet -> treat as empty
          maybeAutoGenerate({ html: "", css: "" });
          return;
        }
  
        const data = snap.data() || {};
        const html = data.html || "";
        const css = data.css || "";
  
        setPageHtml(html);
        setPageCss(css);
  
        maybeAutoGenerate({ html, css });
      },
      (err) => console.error("pages/home listener error:", err)
    );
  
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, websiteId]);

  const handleGeneratePage = async ({ auto = false } = {}) => {
    if (generating) return; // prevent double clicks / duplicate auto runs
    setGenerating(true);
  
    try {
      // 1) show working indicator in chat
      await createMessage({
        userId,
        websiteId,
        messageType: "render",
        who: "Kairos",
        message: auto ? "Kairos is working… generating your first page preview." : "Kairos is working…",
      });
  
      // 2) build the page
      const chattingName = userData?.name || currentUser?.displayName || "";
      const websiteNameSafe = websiteName || websiteSettings?.name || "Website";
      const websiteDescSafe = websiteSettings?.description || "";
  
      const page = await generateOnePage({
        websiteName: websiteNameSafe,
        websiteDescription: websiteDescSafe,
        websiteDesc: prompt || websiteDescSafe,
        chattingName,
      });
  
      // 3) save to Firestore
      const saveRes = await saveGeneratedPage({
        userId,
        websiteId,
        pageId: "home",
        pageTitle: page.pageTitle,
        html: page.html,
        css: page.css,
      });
  
      if (!saveRes.success) throw saveRes.error;
  
      // 4) update UI immediately (listener will also update)
      setPageHtml(page.html);
      setPageCss(page.css);
  
      // 5) confirmation message
      await createMessage({
        userId,
        websiteId,
        messageType: "render",
        who: "Kairos",
        message: "Done ✅ Your first page preview is ready. Tell me what to change.",
      });
  
    } catch (e) {
      console.error("Generate page error:", e);
  
      await createMessage({
        userId,
        websiteId,
        messageType: "render",
        who: "Kairos",
        message: "Sorry — I couldn’t generate the page right now. Please try again.",
      });
  
    } finally {
      setGenerating(false);
    }
  };

  const handleEditWebsite = async () => {
    const instruction = prompt?.trim();
    if (!instruction) return;
    if (!userId || !websiteId) return;
  
    // lock UI
    setGenerating(true);
  
    try {
      // 1) Save the user message
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "User",
        message: instruction,
        action: instruction,
      });
  
      // 3) Call AI with current HTML/CSS
      const res = await editWebsiteCommand({
        instruction,
        currentHtml: pageHtml,
        currentCss: pageCss,
        websiteName: websiteName || websiteSettings?.name || "Website",
      });
  
      // 4) Save updated HTML/CSS
      const upd = await updateWebsitePage({
        userId,
        websiteId,
        pageId: "home",
        html: res.html,
        css: res.css,
      });
  
      if (!upd.success) throw upd.error;
  
      // 5) Update local state immediately (listener will also refresh)
      setPageHtml(res.html);
      setPageCss(res.css);
  
      // 6) Add final response message
      await createMessage({
        userId,
        websiteId,
        messageType: "edit",
        who: "Kairos",
        message: res.friendlyResponse || "Done ✅ I updated your website.",
        action: "Edit",
      });
  
      // 7) Clear textarea
      setPrompt("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
  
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
  };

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

        <button
          className="editor-topbtn"
          onClick={() => navigate("/workspace")}
          aria-label="Back to Workspaces"
        >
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

      {/* LEFT: Conversations (desktop fixed, mobile drawer) */}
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
            {/* Chat viewer (scrolls, newest at bottom) */}
            <div className="chat-viewer" ref={chatScrollRef}>
              {messages.length === 0 ? (
                <p className="muted">No messages yet.</p>
              ) : (
                messages.map((m) => {
                  // Your DB currently stores: sender: "User" | "Kairos"
                  // But your UI used senderType before. This makes it robust for both.
                  const isUser =
                    (m.senderType && m.senderType.toLowerCase() === "user") ||
                    (m.sender && m.sender.toLowerCase() === "user");

                  // Firestore timestamp -> JS Date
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
                    <div
                      key={m.id}
                      className={`chat-row ${isUser ? "is-user" : "is-ai"}`}
                    >
                      <div className={`chat-bubble ${isUser ? "bubble-user" : "bubble-ai"}`}>
                        <div className="chat-msg-text">{m.message || m.text}</div>

                        {/* timestamp */}
                        <div className="chat-msg-time">
                          {timeLabel}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* ✅ Working indicator shows under last message */}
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
            {/* ✅ Mobile last-message preview (only shows on small screens via CSS) */}
            {messages?.length > 0 && (
              <div className="mobile-last-msg">
                <div className="mobile-last-msg-label">
                  {(() => {
                    const last = messages[messages.length - 1];
                    const isUser =
                      (last.senderType && last.senderType.toLowerCase() === "user") ||
                      (last.sender && last.sender.toLowerCase() === "user");
                    return isUser ? "You" : "Kairos";
                  })()}
                </div>

                <div className="mobile-last-msg-text">
                  {(() => {
                    const last = messages[messages.length - 1];
                    return (last.message || last.text || "").toString();
                  })()}
                </div>

                {generating && (
                  <div className="mobile-last-msg-working">Kairos is working…</div>
                )}
              </div>
            )}

            <div className="chatbox">
              <textarea
                ref={textareaRef}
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
              <button
                className="chatbox-send"
                onClick={handleChatSend}
                aria-label="Send"
                disabled={generating}
              >
                <FaPaperPlane />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER: Renderer */}
      <section className="editor-center">
        <div className="renderer-shell">
          {/* <div className="renderer-header">
            <h2>
              <span className="gradient-text">Website</span> Preview
            </h2>
            <p className="renderer-subtext">
              This is your editor canvas. Next we’ll render pages/components here.
            </p>
          </div> */}

          <div className="renderer-canvas">
            {/* <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
              <button className="primary-btn" onClick={handleGeneratePage} disabled={generating}>
                {generating ? "Generating..." : "Generate 1-page site"}
              </button>
              <button className="ghost-btn" onClick={() => { setPageHtml(""); setPageCss(""); }}>
                Clear preview
              </button>
            </div> */}

            <HtmlPreview html={pageHtml} css={pageCss} />
          </div>
        </div>
      </section>

      {/* Chat area on mobile (must be above renderer) */}
      <div className="mobile-chatbar">
        <div className="chatbox">
          <textarea
            ref={textareaRef}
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
          <button className="chatbox-send" onClick={handleChatSend} aria-label="Send">
            <FaPaperPlane />
          </button>
        </div>
      </div>

      {/* RIGHT: Settings + Publish (desktop fixed, mobile drawer) */}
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
              <p className="muted">
                Next: connect domain, publish, and manage versions here.
              </p>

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
