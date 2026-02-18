import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { generateOnePage } from "../pageGenerator";
import { saveGeneratedPage } from "../firebaseHelpers";
import HtmlPreview from "../components/HtmlPreview";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { FaBars, FaCog, FaPaperPlane, FaTimesCircle } from "react-icons/fa";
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

  // Derived
  const websiteName = useMemo(() => {
    return (
      websiteSettings?.name ||
      "Untitled Website"
    );
  }, [websiteSettings]);

  const handleInput = () => {
    const t = textareaRef.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = t.scrollHeight + "px";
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

  const handleSend = async () => {
    // placeholder for next step: add message + call AI + create actions
    if (!prompt.trim()) return;
    console.log("Send prompt:", prompt);
    setPrompt("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleGeneratePage = async () => {
    setGenerating(true);
    try {
      const chattingName = userData?.name || currentUser?.displayName || "";
  
      const page = await generateOnePage({
        websiteName,
        websiteDescription: websiteSettings?.description || "",
        websiteDesc: prompt || "",
        chattingName,
      });
  
      // save to Firestore
      await saveGeneratedPage({
        userId,
        websiteId,
        pageId: "home",
        pageTitle: page.pageTitle,
        html: page.html,
        css: page.css,
      });
  
      // update UI now
      setPageHtml(page.html);
      setPageCss(page.css);
    } catch (e) {
      console.error("Generate page error:", e);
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
          <FaBars />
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
            <FaTimesCircle className="panel-close" onClick={() => setLeftOpen(false)} />
          </div>

          <div className="panel-body">
            {/* Chat viewer (scrolls, newest at bottom) */}
            <div className="chat-viewer" ref={chatScrollRef}>
              {messages.length === 0 ? (
                <p className="muted">No messages yet.</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`chat-msg ${m.senderType === "user" ? "chat-msg-user" : "chat-msg-ai"}`}
                  >
                    <div className="chat-msg-text">{m.message || m.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="panel-footer">
            <div className="chatbox">
              <textarea
                ref={textareaRef}
                className="chatbox-input"
                rows={1}
                placeholder="Tell Kairos what you want to edit..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onInput={handleInput}
              />
              <button className="chatbox-send" onClick={handleSend} aria-label="Send">
                <FaPaperPlane />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER: Renderer */}
      <section className="editor-center">
        {/* Chat area on mobile (must be above renderer) */}
        <div className="mobile-chatbar">
          <div className="chatbox">
            <textarea
              className="chatbox-input"
              rows={1}
              placeholder="Tell Kairos what you want to edit..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onInput={handleInput}
              ref={textareaRef}
            />
            <button className="chatbox-send" onClick={handleSend} aria-label="Send">
              <FaPaperPlane />
            </button>
          </div>
        </div>

        <div className="renderer-shell">
          <div className="renderer-header">
            <h2>
              <span className="gradient-text">Website</span> Preview
            </h2>
            <p className="renderer-subtext">
              This is your editor canvas. Next we’ll render pages/components here.
            </p>
          </div>

          <div className="renderer-canvas">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
              <button className="primary-btn" onClick={handleGeneratePage} disabled={generating}>
                {generating ? "Generating..." : "Generate 1-page site"}
              </button>
              <button className="ghost-btn" onClick={() => { setPageHtml(""); setPageCss(""); }}>
                Clear preview
              </button>
            </div>

            <div style={{ height: "70vh" }}>
              <HtmlPreview html={pageHtml} css={pageCss} />
            </div>
          </div>
        </div>
      </section>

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
