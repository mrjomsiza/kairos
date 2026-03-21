import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from "../context/AuthContext";
import { doc, collection, query, orderBy, onSnapshot, updateDoc, serverTimestamp } from "firebase/firestore";
import { FaCheckCircle, FaCompass, FaLayerGroup, FaPlus, FaBars, FaSignOutAlt, FaPaperPlane, FaTimesCircle, FaChevronRight } from "react-icons/fa";
import './Workspaces.css';
import logo from '../logo.png';
import ThemeToggle from '../components/ThemeToggle';
import Profile from "../components/workspaces/Profile";
import React from "react";
import { db, auth } from "../firebase";
import { signOut } from "firebase/auth";
import BuyCredits from "./BuyCredits";
import { createWebsite } from '../firebaseHelpers';
import { createWebsiteInfo } from '../kairosFunctions';
import { getGeminiTokenUsage } from '../ai-usageFunctions';
import { createProjectFileStructure } from '../websiteSturctureFunctions';

const Workspaces = () => {
  const { currentUser } = useAuth(); // use standard 'user' from AuthContext
  const navigate = useNavigate();

  const userId = currentUser?.uid;

  const [websites, setWebsites] = useState([]);
  const [userData, setUserData] = useState(null);
  const [websiteDesc, setWebsiteDesc] = useState();
  const [buyCredits, setBuyCredits] = useState(false);
  const [more, setMore] = useState(false); // ✅ mobile drawer toggle
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef();
  const textareaRef = useRef(null);
  const [userSettings, setUserSettings] = useState(null);
  const [working, setWorking] = useState();
  const [showCreditsModal, setShowCreditsModal] = useState(false);
  const [fileStructure, setFileStructure] = useState(null);
  
  // example values – replace with your real logic values
  // const [estimatedTokens, setEstimatedTokens] = useState(0);
  const estimatedCredits = 25; // optional if you have it

  const handleInput = () => {
    const textarea = textareaRef.current;
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      console.log("User signed out");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const updateSettings = async (patch) => {
    if (!userId) return;
  
    // 1️⃣ Update local state immediately
    setUserSettings(prev => ({
      ...prev,
      ...patch,
    }));
  
    try {
      // 2️⃣ Persist to Firestore
      const settingsRef = doc(db, "users", userId, "settings", "main");
  
      await updateDoc(settingsRef, {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Failed to update settings:", error);
    }
  };

  const handleSend = async () => {
  
    if (userData?.credits > 25) {
      setWorking(true);
      try {
        const meta = await createWebsiteInfo({ userRequest: websiteDesc, chattingName: userData?.name });
        const result = meta?.result;
        // If meta is a string, parse it
        const safeMeta = typeof meta === "string" ? JSON.parse(meta) : meta;
        const websiteName = safeMeta.websiteName;
        const websiteDescription = safeMeta.websiteDescription;
        const friendlyResponse = safeMeta.friendlyResponse?.trim() || `Hey — I have set up a website called "${meta.websiteName}". I’ll set it up now and we can edit it together.`;
        const userAction = safeMeta.userAction;
        const kairosAction = safeMeta.kairosAction;
        const messageType = "Setup";

        console.log(result);
    
        // Store in state (example)
        const createdWebsite = await createWebsite({
          userId,
          websiteName,
          websiteDescription,
          friendlyResponse,
          websiteDesc,
          messageType,
          userAction,
          kairosAction
        });
        
        if (createdWebsite.success) {
          const websiteId = createdWebsite.newWebsiteId;
          await getGeminiTokenUsage({ result, model: "gemini-2.5-flash-lite", userId, websiteId, userMessage: websiteDesc, action: "Initial Website Website Name Generation." });
          const structureResults = await createProjectFileStructure({ websiteId, userId });
          setFileStructure(structureResults);
          console.log("Website File Structure:\n", structureResults, fileStructure);
          setWorking(false);
          setWebsiteDesc("");
          console.log("Website created: ", websiteId);
          navigate(`/kairos/${websiteId}`)
        }
      } catch (error) {
        console.error("[handleSend] ❌ AI ERROR (raw):", error);
      } finally {
        console.log("[handleSend] done");
      }
    } else {
      setShowCreditsModal(true);
      setWorking(false);
    }
  };

  // Only redirect after we know auth state has loaded
  useEffect(() => {
    if (currentUser === undefined) return; // wait for auth to initialize

    if (currentUser === null) {
      navigate("/");
      return;
    }
  }, [currentUser, navigate]);

  // Fetch user data
  useEffect(() => {
    if (!userId) return;
  
    const userDocRef = doc(db, "users", userId);
  
    const unsubscribe = onSnapshot(
      userDocRef,
      (userSnap) => {
        if (userSnap.exists()) {
          setUserData(userSnap.data());
        } else {
          console.warn("User document does not exist.");
          setUserData(null);
        }
      },
      (error) => {
        console.error("Error listening to user data:", error);
      }
    );
  
    // cleanup listener when userId changes or component unmounts
    return () => unsubscribe();
  }, [userId]);

  // Listen to settings doc (real-time)
    useEffect(() => {
      if (!userId) return;
  
      const settingsRef = doc(db, "users", userId, "settings", "main");
      const unsub = onSnapshot(
        settingsRef,
        (snap) => {
          if (!snap.exists()) {
            setUserSettings(null);
            return;
          }
          const data = snap.data();
          setUserSettings(data);
        },
        (err) => console.error("Settings listener error:", err)
      );
  
      return () => unsub();
    }, [userId]);

  // Fetch websites
  useEffect(() => {
    if (!userId) return;
  
    const sitesCol = collection(db, "workspaces", userId, "websites");
    const q = query(sitesCol, orderBy("createdAt", "desc"));
  
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setWebsites(snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })));
      },
      (error) => {
        console.error("Error listening to websites:", error);
      }
    );
  
    // cleanup listener
    return () => unsubscribe();
  }, [userId]);

  // ✅ If user opens drawer on mobile, then changes to desktop, close the mobile drawer state
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMore(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <main className="workspaces">
      {more && <div className="drawer-overlay" onClick={() => setMore(false)} />}

      <div className="workspace-shell">
        <aside className={`drawer ${more ? "open" : ""}`}>
          <div className="drawer-actions">
            <div className="workspace-brand">
              <img src={logo} alt="Kairos logo" />
              <div>
                <strong>Kairos</strong>
                <small>AI website workspace</small>
              </div>
            </div>

            <div className="drawer-header">
              <h3>Navigation</h3>
              <FaTimesCircle className="close-icon" onClick={() => setMore(false)} />
            </div>

            <nav className="drawer-nav">
              <button type="button"><span>Showcases</span><FaCompass /></button>
              <button type="button"><span>Published</span><FaLayerGroup /></button>
            </nav>

            <div className="drawer-header">
              <h3>My Websites</h3>
              <button className="new-website-button" type="button" onClick={() => textareaRef.current?.focus()}>
                <span>New website</span>
                <FaPlus />
              </button>
            </div>

            <ul className="websites-list">
              {websites.length === 0 ? (
                <div className="no-websites-container">No websites yet — describe your first project below.</div>
              ) : (
                websites.map((site) => (
                  <li key={site.id}>
                    <button className="website" onClick={() => navigate(`/kairos/${site.id}`)} type="button">
                      <span>{site.name}</span>
                      <FaChevronRight className="arrow-icon" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="drawer-profile-section">
            <div className="credits-row">
              <h3><span className="gradient-text-credits">{Number(userData?.credits || 0).toFixed(2)}</span> Credits</h3>
              <button className="buy-credits-button" onClick={() => navigate("/buy-credits", { replace: true })} type="button">
                <FaPlus className="add-icon" />
              </button>
            </div>

            <div className="profile-row">
              <button
                className="profile-button"
                type="button"
                onClick={() => {
                  setProfileOpen(true);
                  setMore(false);
                }}
              >
                {userData?.name || "Your profile"}
              </button>

              <div className="workspace-topbar-actions">
                <ThemeToggle />
                <button className="logout-wrapper-box" type="button" onClick={handleSignOut}>
                  <FaSignOutAlt className="logout-icon" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        <section className="workspace-main">
          <header className="workspace-topbar-mobile">
            <button className="mobile-icon-btn" type="button" onClick={() => setMore((prev) => !prev)}>
              <FaBars className="more-icon" />
            </button>
            <ThemeToggle />
            <button className="mobile-icon-btn primary" type="button" onClick={() => navigate("/buy-credits", { replace: true })}>
              <FaPlus className="add-icon" />
            </button>
          </header>

          <div className="workspace-content">
            <div>
              {userSettings?.marketingPrompt && !working && (
                <div className="marketing-prompt">
                  Receive product updates?
                  <button onClick={() => updateSettings({ receiveMarketing: true, marketingPrompt: false })}>Yes</button>
                  <button onClick={() => updateSettings({ receiveMarketing: false, marketingPrompt: false })}>No</button>
                  <FaTimesCircle
                    className="close-prompt"
                    onClick={() => updateSettings({ receiveMarketing: false, marketingPrompt: false })}
                  />
                </div>
              )}

              <div className="workspace-hero">
                <div className="workspace-hero-card">
                  {!working ? (
                    <>
                      <h1>Welcome back, <span className="gradient-text">{userData?.name || "creator"}</span>.</h1>
                      <h2>Describe the site you want and Kairos will start the first version for you.</h2>
                      <p className="workspace-subcopy">
                        This refreshed workspace is designed like a modern AI studio: cleaner navigation, stronger hierarchy, and light/dark mode support while keeping your current website-generation logic untouched.
                      </p>
                    </>
                  ) : (
                    <>
                      <h1><span className="gradient-text">Kairos</span> is working on your site.</h1>
                      <h2>You’ll be redirected as soon as the initial setup is ready.</h2>
                      <p className="workspace-subcopy">We’re generating structure, content direction, and the starting project files now.</p>
                    </>
                  )}

                  <div className="workspace-stat-row">
                    <div className="workspace-stat">
                      <strong>{websites.length}</strong>
                      <span>Projects in this workspace</span>
                    </div>
                    <div className="workspace-stat">
                      <strong>{Number(userData?.credits || 0).toFixed(2)}</strong>
                      <span>Credits available</span>
                    </div>
                    <div className="workspace-stat">
                      <strong>{working ? "Generating" : "Ready"}</strong>
                      <span>Builder status</span>
                    </div>
                  </div>
                </div>

                <aside className="workspace-side-card">
                  <span className="section-chip">Quick start</span>
                  <h3>Great prompts to try</h3>
                  <ul>
                    <li><FaCheckCircle /> Build a luxury interior design studio with a bold hero and portfolio pages.</li>
                    <li><FaCheckCircle /> Create a modern restaurant site with online ordering and reservation sections.</li>
                    <li><FaCheckCircle /> Design a clean SaaS landing page with testimonials, pricing, and FAQ.</li>
                  </ul>
                </aside>
              </div>
            </div>

            <div className="kairos-chat-section">
              <div className="kairos-chat-section-row">
                <button className="chat-add" ref={dropdownRef} type="button">
                  <FaPlus className="chat-add-icon" />
                </button>

                <div className="textarea-row">
                  <textarea
                    className="website-desc"
                    rows={1}
                    placeholder="Describe the website you want Kairos to build..."
                    value={websiteDesc}
                    onChange={(e) => setWebsiteDesc(e.target.value)}
                    onInput={handleInput}
                    ref={textareaRef}
                    disabled={working}
                  />

                  <button className="send-icon" onClick={handleSend} disabled={working} type="button">
                    <FaPaperPlane />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {buyCredits && <BuyCredits onClose={() => setBuyCredits(false)} />}

      {profileOpen && (
        <Profile userId={userId} userData={userData} websites={websites} onClose={() => setProfileOpen(false)} />
      )}

      {showCreditsModal && (
        <div className="kairos-modal-overlay" role="dialog" aria-modal="true">
          <div className="kairos-modal">
            <div className="kairos-modal-header">
              <h3 className="kairos-modal-title">Not enough credits</h3>
              <button className="kairos-modal-close mobile-icon-btn" onClick={() => setShowCreditsModal(false)} aria-label="Close" type="button">
                <FaTimesCircle />
              </button>
            </div>

            <div className="kairos-modal-body">
              <p className="kairos-modal-text">You don’t have enough credits to complete this action.</p>

              <div className="kairos-modal-metrics">
                {estimatedCredits !== null && estimatedCredits !== undefined && (
                  <div className="kairos-metric">
                    <span className="kairos-metric-label">Estimated credits</span>
                    <span className="kairos-metric-value">{Number(estimatedCredits || 0).toLocaleString()}</span>
                  </div>
                )}

                {userData?.credits !== null && userData?.credits !== undefined && (
                  <div className="kairos-metric">
                    <span className="kairos-metric-label">Your credits</span>
                    <span className="kairos-metric-value">{Number(userData?.credits || 0).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="kairos-modal-footer">
              <button className="kairos-btn ghost" type="button" onClick={() => setShowCreditsModal(false)}>Close</button>
              <button className="kairos-btn primary" type="button" onClick={() => navigate("/buy-credits")}>Buy credits</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Workspaces;
