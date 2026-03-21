import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaEye, FaEyeSlash, FaSparkles } from "react-icons/fa";
import "./Authentication.css";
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
import { useAuth } from "../context/AuthContext";

const Authentication = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("signup");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const googleProvider = new GoogleAuthProvider();
  const { currentUser, loading } = useAuth();

  useEffect(() => {
    if (loading || !currentUser) return;

    const pendingPlan = localStorage.getItem("kairos_pending_plan");
    if (pendingPlan) {
      localStorage.removeItem("kairos_pending_plan");
      navigate(`/checkout?plan=${encodeURIComponent(pendingPlan)}`, { replace: true });
    }
  }, [currentUser, loading, navigate]);

  const handleOAuth = async (provider) => {
    try {
      setLoadingLocal(true);
      setError("");
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingLocal(false);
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
      setLoadingLocal(true);
      setError("");
      setMessage("");

      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      }

      if (mode === "signup") {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingLocal(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      setLoadingLocal(true);
      setError("");
      setMessage("");
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingLocal(false);
    }
  };

  return (
    <main className="auth-page-shell">
      <div className="auth-background-orb auth-background-orb-one" />
      <div className="auth-background-orb auth-background-orb-two" />

      <header className="auth-topbar">
        <button className="back-home-btn" type="button" onClick={() => navigate("/")}>
          <FaArrowLeft /> Back home
        </button>
        <ThemeToggle />
      </header>

      <section className="auth-layout">
        <aside className="auth-marketing-pane glass-panel">
          <div className="auth-branding">
            <img src={logo} alt="Kairos logo" className="auth-brand-logo" />
            <div>
              <span className="section-chip"><FaSparkles /> New interface</span>
              <h1>Everything you need to start building with Kairos.</h1>
            </div>
          </div>

          <p>
            The refreshed experience focuses on clarity, momentum, and a stronger premium feel while keeping your existing website-building flows intact.
          </p>

          <div className="auth-benefits">
            <div><strong>Fast onboarding</strong><span>Choose your plan and move directly into the builder.</span></div>
            <div><strong>Theme aware</strong><span>Switch between light and dark mode from day one.</span></div>
            <div><strong>Built for iteration</strong><span>Move from account creation to editing without friction.</span></div>
          </div>
        </aside>

        <div className="auth-form-pane glass-panel">
          <div className="auth-pane-header">
            <span className="section-chip">Secure access</span>
            <h2>{mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Log into Kairos"}</h2>
            <p>Continue with Google or sign in with email to open your workspace.</p>
          </div>

          <div className="auth-box auth-page-box">
            {mode !== "reset" && (
              <>
                <button className="auth auth-social" onClick={() => handleOAuth(googleProvider)} disabled={loadingLocal}>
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
              <button className="auth auth-submit" onClick={handlePasswordReset} disabled={loadingLocal || !email}>
                Send reset link
              </button>
            ) : (
              <button className="auth auth-submit" onClick={handleEmailAuth} disabled={loadingLocal || !email || !password}>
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
      </section>
    </main>
  );
};

export default Authentication;
