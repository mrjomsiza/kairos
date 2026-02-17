import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { websiteId } = useParams();

  const userId = currentUser?.uid;

  // UI state
  const [leftOpen, setLeftOpen] = useState(false);   // mobile drawer
  const [rightOpen, setRightOpen] = useState(false); // mobile drawer
  const [prompt, setPrompt] = useState("");
  const textareaRef = useRef(null);

  // Data
  const [webSettings, setWebSettings] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState("setup"); // default
  const [messages, setMessages] = useState([]);

  // Derived
  const websiteTitle = useMemo(() => {
    return (
      webSettings?.name ||
      webSettings?.websiteName ||
      "Untitled Website"
    );
  }, [webSettings]);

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
      "main"
    );

    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        setWebSettings(snap.exists() ? snap.data() : null);
      },
      (err) => console.error("webSettings listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId]);

  // Load conversations list (docs under conversations/)
  useEffect(() => {
    if (!userId || !websiteId) return;

    const convCol = collection(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "conversations"
    );

    const q = query(convCol, orderBy("createdAt", "desc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setConversations(items);

        // If active conversation doesn't exist anymore, fallback to first item
        if (items.length > 0) {
          const stillExists = items.some((c) => c.id === activeConversationId);
          if (!stillExists) setActiveConversationId(items[0].id);
        }
      },
      (err) => console.error("conversations listener error:", err)
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, websiteId]);

  // Load messages for active conversation
  useEffect(() => {
    if (!userId || !websiteId || !activeConversationId) return;

    const msgCol = collection(
      db,
      "workspaces",
      userId,
      "websites",
      websiteId,
      "conversations",
      activeConversationId,
      "messages"
    );

    const q = query(msgCol, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("messages listener error:", err)
    );

    return () => unsub();
  }, [userId, websiteId, activeConversationId]);

  const handleSend = async () => {
    // placeholder for next step: add message + call AI + create actions
    if (!prompt.trim()) return;
    console.log("Send prompt:", prompt);
    setPrompt("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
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
          <span className="editor-title-text">{websiteTitle}</span>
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
            {conversations.length === 0 ? (
              <div className="panel-empty">
                <p>No conversations yet</p>
              </div>
            ) : (
              <ul className="conversation-list">
                {conversations.map((c) => {
                  const label = c.title || c.conversationType || c.id;
                  const active = c.id === activeConversationId;
                  return (
                    <li key={c.id}>
                      <button
                        className={`conversation-item ${active ? "active" : ""}`}
                        onClick={() => {
                          setActiveConversationId(c.id);
                          setLeftOpen(false);
                        }}
                      >
                        <span className="conversation-name">{label}</span>
                        <span className="conversation-meta">
                          {c.mode || ""}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="panel-footer">
            <div className="chatbox">
              <textarea
                ref={textareaRef}
                className="chatbox-input"
                rows={1}
                placeholder="Ask Kairos..."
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
              placeholder="Ask Kairos..."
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
            {/* Placeholder renderer */}
            <div className="renderer-placeholder">
              <div className="placeholder-card">
                <h3>{websiteTitle}</h3>
                <p>{webSettings?.description || webSettings?.websiteDescription || "No description yet."}</p>

                <div className="placeholder-row">
                  <div className="pill">Responsive</div>
                  <div className="pill">Live Preview</div>
                  <div className="pill">Actions</div>
                </div>
              </div>

              <div className="placeholder-grid">
                <div className="placeholder-tile" />
                <div className="placeholder-tile" />
                <div className="placeholder-tile" />
                <div className="placeholder-tile" />
                <div className="placeholder-tile" />
                <div className="placeholder-tile" />
              </div>
            </div>
          </div>

          {/* Optional: show current conversation messages preview */}
          <div className="messages-peek">
            <h3>Conversation: {activeConversationId}</h3>
            <div className="messages-list">
              {messages.length === 0 ? (
                <p className="muted">No messages yet.</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`msg ${m.senderType === "user" ? "msg-user" : "msg-ai"}`}
                  >
                    <div className="msg-meta">
                      <span className="msg-sender">{m.senderType}</span>
                    </div>
                    <div className="msg-text">{m.text}</div>
                  </div>
                ))
              )}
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
                <span className="kv-value">{websiteTitle}</span>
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
