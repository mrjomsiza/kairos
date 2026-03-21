import React, { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaCheckCircle,
  FaEye,
  FaEyeSlash,
  FaGlobeAmericas,
  FaLayerGroup,
  FaMagic,
  FaRobot,
  FaSparkles,
} from "react-icons/fa";
import "./Home.css";
import logo from "../logo.png";
import ThemeToggle from "../components/ThemeToggle";

import {
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";

import { auth } from "../firebase";

const Home = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [billing, setBilling] = useState("monthly");
  const [showCompare, setShowCompare] = useState(false);

  const navigate = useNavigate();
  const googleProvider = new GoogleAuthProvider();
  const annualMultiplier = 10;

  const mkPrice = useCallback(
    (monthlyUsd) => {
      if (monthlyUsd === 0) return { display: "$0", sub: "to start" };
      if (billing === "monthly") return { display: `$${monthlyUsd}`, sub: "/month" };
      return { display: `$${monthlyUsd * annualMultiplier}`, sub: "/year" };
    },
    [billing]
  );

  const startWithPlan = useCallback(
    (planKey) => {
      localStorage.setItem("kairos_pending_plan", planKey);
      navigate("/authentication");
    },
    [navigate]
  );

  const plans = useMemo(
    () => [
      {
        key: "free",
        name: "Free",
        price: mkPrice(0),
        note: "Launch your first AI-made site and pay only as you grow.",
        bullets: ["1 website", "Unlimited pages", "Custom domain", "10 AI credits", "Basic SEO + analytics"],
        cta: "Start free",
        onClick: () => startWithPlan("free"),
      },
      {
        key: "startup",
        name: "Startup",
        price: mkPrice(5),
        note: "A polished setup for solo founders and new businesses.",
        bullets: ["10 websites", "10 custom domains", "70 AI credits", "Priority support", "Full SEO + analytics"],
        cta: "Choose Startup",
        onClick: () => startWithPlan("startup"),
      },
      {
        key: "business",
        name: "Business",
        price: mkPrice(20),
        note: "Best value for brands running multiple active projects.",
        bullets: ["Unlimited websites", "Unlimited domains", "150 AI credits", "20GB bandwidth", "Branding off"],
        cta: "Go Business",
        featured: true,
        onClick: () => startWithPlan("business"),
      },
      {
        key: "agency",
        name: "Agency",
        price: mkPrice(50),
        note: "For teams managing client work at high speed and scale.",
        bullets: ["Unlimited everything", "300 AI credits", "Best PAYG rates", "Agent priority support", "Advanced forms"],
        cta: "Go Agency",
        onClick: () => startWithPlan("agency"),
      },
    ],
    [mkPrice, startWithPlan]
  );

  const compareRows = useMemo(
    () => [
      { label: "Websites", free: "1", startup: "10", business: "Unlimited", agency: "Unlimited" },
      { label: "Custom domains", free: "1", startup: "10", business: "Unlimited", agency: "Unlimited" },
      { label: "AI credits", free: "10", startup: "70", business: "150", agency: "300" },
      { label: "Storage", free: "100MB", startup: "1GB", business: "15GB", agency: "25GB" },
      { label: "Forms", free: "1", startup: "10", business: "200", agency: "Unlimited" },
      { label: "Support", free: "Email", startup: "Priority", business: "Higher priority", agency: "Agent priority" },
      { label: "Branding", free: "On", startup: "Optional", business: "Off", agency: "Off" },
      { label: "PAYG extra submissions", free: "$0.02", startup: "$0.02", business: "$0.02", agency: "$0.02" },
    ],
    []
  );

  const handleOAuth = async (provider) => {
    try {
      setLoading(true);
      setError("");
      await signInWithPopup(auth, provider);
      navigate("/workspaces");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (password.length < 6 && mode !== "reset") {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
        navigate("/workspaces");
      }

      if (mode === "signup") {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        navigate("/workspaces");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="home home-page">
      <div className="home-shell">
        <header className="home-topbar" id="top">
          <button className="brand-lockup" type="button" onClick={() => navigate("/")}>
            <img src={logo} alt="Kairos logo" className="brand-mark" />
            <span>
              <strong>Kairos</strong>
              <small>AI website builder</small>
            </span>
          </button>

          <div className="home-topbar-actions">
            <ThemeToggle />
            <button className="ghost-action" type="button" onClick={() => navigate("/pricing")}>
              Pricing
            </button>
            <button className="primary-action" type="button" onClick={() => navigate("/authentication")}>
              Open app
            </button>
          </div>
        </header>

        <section className="hero hero-modern">
          <div className="hero-grid">
            <div className="hero-copy glass-panel">
              <div className="hero-badge"><FaSparkles /> Reimagined AI site creation</div>
              <h1>Design, launch, and refine your website in one conversation.</h1>
              <p>
                Kairos turns natural language into polished websites, then keeps editing with you in real time. The new interface is brighter, cleaner, and built for faster momentum.
              </p>

              <div className="hero-metrics">
                <div><strong>Minutes</strong><span>from idea to live site</span></div>
                <div><strong>Live edits</strong><span>with chat-first workflows</span></div>
                <div><strong>Modern themes</strong><span>plus light and dark mode</span></div>
              </div>

              <div className="hero-actions">
                <button className="primary-action large" type="button" onClick={() => navigate("/authentication")}>
                  Start building <FaArrowRight />
                </button>
                <button className="secondary-action large" type="button" onClick={() => setShowCompare((current) => !current)}>
                  {showCompare ? "Hide plan details" : "Explore plans"}
                </button>
              </div>
            </div>

            <div className="hero-auth-card glass-panel">
              <div className="auth-card-header">
                <span className="section-chip">Instant access</span>
                <h2>{mode === "signup" ? "Create your workspace" : mode === "reset" ? "Reset access" : "Welcome back"}</h2>
                <p>Jump back into your AI website studio with a simpler onboarding flow.</p>
              </div>

              <div className="auth-box auth-box-modern">
                {mode !== "reset" && (
                  <>
                    <button className="auth auth-social" onClick={() => handleOAuth(googleProvider)} disabled={loading}>
                      Continue with Google
                    </button>
                    <div className="divider">or continue with email</div>
                  </>
                )}

                {mode === "signup" && (
                  <input type="text" placeholder="Display Name" value={name} onChange={(e) => setName(e.target.value)} />
                )}

                <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />

                {mode !== "reset" && (
                  <div className="password-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                )}

                {mode === "reset" ? (
                  <button className="auth auth-submit" onClick={handlePasswordReset} disabled={loading || !email}>
                    Send reset link
                  </button>
                ) : (
                  <button className="auth auth-submit" onClick={handleEmailAuth} disabled={loading || !email || !password}>
                    {mode === "login" ? "Continue with Email" : "Create Account"}
                  </button>
                )}

                {error && <p className="error">{error}</p>}
                {message && <p className="success">{message}</p>}

                <div className="auth-links">
                  {mode === "login" && (
                    <>
                      <button onClick={() => setMode("reset")}>Forgot password?</button>
                      <button onClick={() => setMode("signup")}>Create an account</button>
                    </>
                  )}
                  {mode === "signup" && <button onClick={() => setMode("login")}>Already have an account?</button>}
                  {mode === "reset" && <button onClick={() => setMode("login")}>Back to login</button>}
                </div>

                <p className="legal-caption">By continuing, you agree to the policies below.</p>
                <div className="legal-links">
                  <button className="legal-link-btn" onClick={() => navigate("/privacy-policy")} type="button">Privacy Policy</button>
                  <button className="legal-link-btn" onClick={() => navigate("/terms-and-conditions")} type="button">Terms & Conditions</button>
                  <button className="legal-link-btn" onClick={() => navigate("/cookie-policy")} type="button">Cookie Policy</button>
                  <button className="legal-link-btn" onClick={() => navigate("/refund-policy")} type="button">Refund Policy</button>
                  <button className="legal-link-btn" onClick={() => navigate("/acceptable-use-policy")} type="button">Acceptable Use</button>
                  <button className="legal-link-btn" onClick={() => navigate("/ai-use-policy")} type="button">AI Use & Content Policy</button>
                  <button className="legal-link-btn" onClick={() => navigate("/subscription-policy")} type="button">Subscription Policy</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features section-block">
          <div className="section-heading">
            <span className="section-chip">What changes with Kairos</span>
            <h2>Everything feels more like a premium creative studio.</h2>
          </div>
          <div className="feature-grid">
            <div className="card feature-card glass-panel"><FaMagic /><h3>Prompt-to-design flow</h3><p>Describe the experience you want and Kairos assembles a beautiful first draft fast.</p></div>
            <div className="card feature-card glass-panel"><FaRobot /><h3>Live AI collaboration</h3><p>Keep refining layouts, messaging, visuals, and structure through chat without leaving the builder.</p></div>
            <div className="card feature-card glass-panel"><FaLayerGroup /><h3>Built for iteration</h3><p>Switch between ideas, pages, and themes quickly with a workspace designed for momentum.</p></div>
            <div className="card feature-card glass-panel"><FaGlobeAmericas /><h3>Ready to publish</h3><p>Go from draft to public website with custom domains, commerce support, and analytics-ready pages.</p></div>
          </div>
        </section>

        <section className="pricing section-block">
          <div className="section-heading centered">
            <span className="section-chip">Pricing</span>
            <h2>Clear plans for solo builders, businesses, and agencies.</h2>
          </div>

          <div className="billing-toggle-wrap">
            <div className="billing-toggle" role="group" aria-label="Billing period toggle">
              <button className={billing === "monthly" ? "billing-btn active" : "billing-btn"} onClick={() => setBilling("monthly")} type="button">Monthly</button>
              <button className={billing === "annual" ? "billing-btn active" : "billing-btn"} onClick={() => setBilling("annual")} type="button">Annual <span className="billing-badge">2 months free</span></button>
            </div>
            <p className="billing-subtext">Annual plans are charged once yearly with the equivalent of two months free.</p>
          </div>

          <div className="pricing-grid">
            {plans.map((p) => (
              <div key={p.key} className={`price-card glass-panel ${p.featured ? "featured" : ""}`}>
                <div className="price-card-column">
                  <div className="price-card-head">
                    <h3>{p.name}</h3>
                    {p.featured && <span className="featured-pill">Popular</span>}
                  </div>
                  <p className="price">{p.price.display} <span className="price-sub">{p.price.sub}</span></p>
                  <p className="price-note">{p.note}</p>
                  <ul>
                    {p.bullets.map((b, idx) => (
                      <li key={idx}><FaCheckCircle /> {b}</li>
                    ))}
                  </ul>
                </div>
                <button className="primary-action card-action" onClick={p.onClick} type="button">{p.cta}</button>
              </div>
            ))}
          </div>

          <div className="compare-wrap">
            <button className="compare-btn" type="button" onClick={() => setShowCompare((s) => !s)}>
              {showCompare ? "Hide plan details" : "Show plan details"}
            </button>
            {showCompare && (
              <div className="compare-table-wrap glass-panel">
                <div className="compare-table">
                  <div className="compare-row compare-head">
                    <div className="compare-cell feature">Feature</div>
                    <div className="compare-cell">Free</div>
                    <div className="compare-cell">Startup</div>
                    <div className="compare-cell">Business</div>
                    <div className="compare-cell">Agency</div>
                  </div>
                  {compareRows.map((r, idx) => (
                    <div className="compare-row" key={idx}>
                      <div className="compare-cell feature">{r.label}</div>
                      <div className="compare-cell" data-label="Free">{r.free}</div>
                      <div className="compare-cell" data-label="Startup">{r.startup}</div>
                      <div className="compare-cell" data-label="Business">{r.business}</div>
                      <div className="compare-cell" data-label="Agency">{r.agency}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="cta section-block glass-panel">
          <span className="section-chip">Ready when you are</span>
          <h2>Start building with Kairos.</h2>
          <p>Your next website is one conversation away, now with a modern multi-theme experience.</p>
          <button className="primary-action large" onClick={() => navigate("/authentication")}>Start chatting</button>
        </section>

        <footer className="footer glass-panel">
          <div className="footer-brand">
            <img src={logo} alt="Kairos Logo" className="footer-logo" />
            <div>
              <strong>Kairos AI</strong>
              <p>Website creation, reimagined for 2026.</p>
            </div>
          </div>
          <div className="legal-links">
            <button className="legal-link-btn" onClick={() => navigate("/privacy-policy")} type="button">Privacy Policy</button>
            <button className="legal-link-btn" onClick={() => navigate("/terms-and-conditions")} type="button">Terms & Conditions</button>
            <button className="legal-link-btn" onClick={() => navigate("/cookie-policy")} type="button">Cookie Policy</button>
            <button className="legal-link-btn" onClick={() => navigate("/refund-policy")} type="button">Refund Policy</button>
            <button className="legal-link-btn" onClick={() => navigate("/acceptable-use-policy")} type="button">Acceptable Use</button>
            <button className="legal-link-btn" onClick={() => navigate("/ai-use-policy")} type="button">AI Use & Content Policy</button>
            <button className="legal-link-btn" onClick={() => navigate("/subscription-policy")} type="button">Subscription Policy</button>
          </div>
        </footer>
      </div>
    </main>
  );
};

export default Home;
