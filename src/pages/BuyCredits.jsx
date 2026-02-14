import React, { useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import "./BuyCredits.css";
import "./Checkout.css";

const clampInt = (v, min, max) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
};

/**
 * Pricing rules (USD) — you can tweak anytime
 * Base: $1 = 5 credits  => $0.20 per credit
 * Bulk discounts:
 * - 25+ credits  => 10% off
 * - 50+ credits  => 20% off
 * - 100+ credits => 25% off
 * - 250+ credits => 30% off
 * - 500+ credits => 40% off
 *
 * NOTE: The SERVER must enforce the same pricing.
 * This is just for UI display.
 */
const estimateUsdForCredits = (credits) => {
  const c = Number(credits);
  if (!Number.isFinite(c) || c <= 0) return 0;

  const basePerCredit = 0.2; // $0.20 per credit (since $1 = 5 credits)
  let discount = 0;

  if (c >= 500) discount = 0.40;
  else if (c >= 250) discount = 0.30;
  else if (c >= 100) discount = 0.25;
  else if (c >= 50) discount = 0.20;
  else if (c >= 25) discount = 0.10;

  const raw = c * basePerCredit;
  const discounted = raw * (1 - discount);

  // round to 2 decimals
  return Math.round(discounted * 100) / 100;
};

const BuyCredits = (onClose) => {
  const navigate = useNavigate();
  const { currentUser, userData, userSettings, loading } = useAuth();

  const [creditsInput, setCreditsInput] = useState(25);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const presets = useMemo(() => [5, 25, 50, 100, 250, 500, 1000], []);

  const settingsRef = useMemo(() => {
    if (!currentUser) return null;
    return doc(db, "users", currentUser.uid, "settings", "main");
  }, [currentUser]);

  const formatMoney = (amount, currency) => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
    } catch {
      return `${currency} ${amount}`;
    }
  };

  const credits = clampInt(creditsInput, 1, 100000); // allow big, but keep sane
  const tokens = credits * 1000;
  const estimatedUsd = estimateUsdForCredits(credits);
  const perCredit = credits > 0 ? Math.round((estimatedUsd / credits) * 1000) / 1000 : 0;

  const beginCreditCheckout = useCallback(async () => {
    if (loading) return;

    if (!currentUser) {
      navigate("/authentication", { replace: true });
      return;
    }
    if (!settingsRef) return;

    setBusy(true);
    setError("");

    try {
      // ✅ Save intent to Firestore so Checkout can read it (and survives refresh)
      await updateDoc(settingsRef, {
        creditPurchaseStatus: "payment-ongoing",
        creditPurchaseCredits: credits,
        // store UI estimate (server will enforce real price)
        creditPurchaseAmountUsdEstimated: estimatedUsd,
        creditPurchaseTokens: tokens,
        updatedAt: serverTimestamp(),
      });

      // optional local fallback
      localStorage.setItem("kairos_purchase_type", "credits");

      // ✅ Reuse the SAME checkout page
      navigate(`/checkout?type=credits`, { replace: false });
    } catch (e) {
      setError(e?.message || "Could not start credits checkout. Try again.");
    } finally {
      setBusy(false);
    }
  }, [credits, estimatedUsd, tokens, currentUser, loading, navigate, settingsRef]);

  const currentCredits = userData?.credits ?? 0;
  const planKey = (userSettings?.planKey || "free").toLowerCase();

  return (
    <main className="home">
      <section className="checkout buy-credits">
        <div className="checkout-header">
          <h2 onClick={onClose}>
            Buy <span className="gradient-text">Credits</span>
          </h2>
          <p className="checkout-subtitle">
            Credits are used for AI actions. <b>1 credit = 1,000 tokens</b>. Buy once-off credits anytime.
          </p>
        </div>

        <div className="credits-layout">
          {/* LEFT */}
          <div className="checkout-card credits-card">
            <div className="credits-top">
              <div>
                <h3>Your Credits</h3>
                <p className="tiny muted">
                  Current plan: <b className="cap">{planKey}</b>
                </p>
              </div>

              <div className="credits-balance">
                <span className="credits-balance-label">Balance</span>
                <span className="credits-balance-value">{currentCredits}</span>
              </div>
            </div>

            <div className="credits-input-wrap">
              <label className="credits-label" htmlFor="credits">
                Enter credits to buy
              </label>

              <div className="credits-input-row">
                <input
                  id="credits"
                  type="number"
                  min={1}
                  max={100000}
                  value={creditsInput}
                  onChange={(e) => setCreditsInput(e.target.value)}
                  disabled={busy}
                  className="credits-input"
                />
                <div className="credits-unit">credits</div>
              </div>

              <div className="credits-presets">
                {presets.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`preset-btn ${credits === c ? "active" : ""}`}
                    onClick={() => setCreditsInput(c)}
                    disabled={busy}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <p className="tiny muted" style={{ marginTop: 10 }}>
                Tip: larger bundles get better rates automatically.
              </p>
            </div>

            {error && <p className="error" style={{ marginTop: 10 }}>{error}</p>}

            <div className="credits-actions">
              <button
                className="primary-btn"
                type="button"
                onClick={beginCreditCheckout}
                disabled={busy || credits <= 0}
              >
                {busy ? "Preparing checkout..." : "Proceed to payment"}
              </button>

              <button
                className="secondary-btn"
                type="button"
                onClick={navigate("/workspace", {replace: true})}
                disabled={busy}
              >
                Back
              </button>
            </div>
          </div>

          {/* RIGHT */}
          <div className="checkout-card featured credits-summary">
            <h3>Summary</h3>

            <div className="summary-box">
              <div className="summary-row">
                <span>Credits</span>
                <span className="summary-total">{credits}</span>
              </div>
              <div className="summary-row">
                <span>Tokens</span>
                <span className="summary-total">{tokens.toLocaleString()}</span>
              </div>
              <div className="summary-row">
                <span>Estimated total (USD)</span>
                <span className="summary-total">{formatMoney(estimatedUsd, "USD")}</span>
              </div>
              <div className="summary-row">
                <span>Est. rate</span>
                <span className="muted">{formatMoney(perCredit, "USD")} / credit</span>
              </div>

              <div className="summary-note">
                <p>
                  You are USD-priced. Paystack will charge in <b>ZAR</b> using a live <b>USD→ZAR</b> rate at checkout time.
                </p>
              </div>
            </div>

            <div className="credits-fineprint">
              <p className="tiny">
                Credits are once-off purchases (not recurring). We’ll add the credits to your account after payment verification.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default BuyCredits;
