import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { doc, getDoc, updateDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import "./PaymentCallBack.css";

const PaymentCallBack = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { currentUser, loading } = useAuth();

  const VERIFY_URL = process.env.REACT_APP_VERIFY_PAYSTACK_URL;

  const [busy, setBusy] = useState(true);
  const [statusMsg, setStatusMsg] = useState("Verifying payment...");
  const [error, setError] = useState("");

  // We use Firestore planStatus to drive UI:
  // "success" | "failed" | "pending" | "active" | etc.
  const [planStatus, setPlanStatus] = useState(""); // success | failed | ...
  const [planKey, setPlanKey] = useState(""); // from Firestore or Paystack metadata

  const reference = useMemo(() => {
    return (
      params.get("reference") ||
      params.get("trxref") ||
      localStorage.getItem("kairos_last_paystack_reference") ||
      ""
    );
  }, [params]);

  useEffect(() => {
    if (reference) {
      localStorage.setItem("kairos_last_paystack_reference", reference);
    }
  }, [reference]);

  useEffect(() => {
    // ✅ stop AuthContext from sending user back to checkout after Paystack returns
    localStorage.removeItem("kairos_pending_plan");
  }, []);

  const settingsRef = useMemo(() => {
    if (!currentUser) return null;
    return doc(db, "users", currentUser.uid, "settings", "main");
  }, [currentUser]);

  // optional fallback: if query ref is missing, pull from Firestore settings
  useEffect(() => {
    const fillMissingRef = async () => {
      if (reference || !settingsRef) return;
      const snap = await getDoc(settingsRef);
      const s = snap.exists() ? snap.data() : {};
      console.log(s);
      // if still missing, you could set state from s.lastPaymentReference
    };
    fillMissingRef();
  }, [reference, settingsRef]);

  // ✅ Verify once on page load, then write planStatus "success" or "failed"
  useEffect(() => {
    const run = async () => {

      // ✅ Wait for auth hydration to finish
      if (loading) {
        return;
      }

      // ✅ Only after loading finishes, decide if user is logged in
      if (!currentUser) {
        setBusy(false);
        setError("You are not logged in. Please log in to complete verification.");
        return;
      }

      if (!reference) {
        setBusy(false);
        setError("Missing payment reference in callback URL.");
        return;
      }

      if (!VERIFY_URL) {
        setBusy(false);
        setError("Missing REACT_APP_VERIFY_PAYSTACK_URL in your frontend environment.");
        return;
      }

      if (!settingsRef) {
        setBusy(false);
        setError("Could not load your billing settings. Please refresh and try again.");
        return;
      }

      try {
        setBusy(true);
        setError("");
        setStatusMsg("Checking with Paystack...");

        // Read current settings first (to know which plan they intended)
        const snap = await getDoc(settingsRef);
        const currentSettings = snap.exists() ? snap.data() : {};
        const currentPlanStatus = String(currentSettings?.planStatus || "").toLowerCase();

        // Check which purchse is being done, whether new, upgrade or buying credits
        const currentUpgradeStatus = String(currentSettings?.upgradePlanStatus || "").toLowerCase();

        // Which flow is this payment for?
        const isUpgradeFlow = currentUpgradeStatus === "upgrading";
        const isNewPurchaseFlow = !isUpgradeFlow && currentPlanStatus === "payment-ongoing";


        const intendedPlanKey = currentSettings?.planKey || "";

        // Verify with your backend
        const resp = await fetch(`${VERIFY_URL}?reference=${encodeURIComponent(reference)}`);
        console.log(resp);
        const data = await resp.json();

        // Paystack verify endpoint returns { status: "success" | ... }
        if (!resp.ok) {
          throw new Error(data?.error || "Verification failed.");
        }

        // Extract planKey from metadata if available, otherwise use existing intended planKey
        const meta = data?.metadata || {};
        const verifiedPlanKey = meta?.planKey || intendedPlanKey;
        const billing = meta?.billing;

        console.log(data.status);
        console.log(data.authorization?.reusable);

        setPlanKey(verifiedPlanKey || "");

        if (data.status !== "success") {
          // Mark failed (don’t auto-redirect)
          setStatusMsg("Payment failed.");
          setPlanStatus("failed");

          const failedPayload = {
            paystackReference: data.reference || reference,
            paystackPaidAt: data.paidAt || null,
            paystackCurrency: data.currency || "ZAR",
            lastPaymentReference: data.reference || reference,
            updatedAt: serverTimestamp(),
          };
          
          // ✅ If upgrade flow, do NOT touch main plan fields
          if (isUpgradeFlow) {
            failedPayload.upgradePlanStatus = "failed";
          } 
          
          else if (isNewPurchaseFlow) {
            failedPayload.planStatus = "failed";
          }

          // ✅ Fallback: if neither status says payment-ongoing, don’t accidentally downgrade/overwrite
          else {
            failedPayload.planStatusSetBy = "PaymentCallBack: failed (no matching flow)";
          }
          
          await updateDoc(settingsRef, failedPayload);

          return;
        }



        // ✅ Payment success (but not active yet)
        setStatusMsg("Payment verified successfully.");
        setPlanStatus("success");

        const now = new Date();
        const next = new Date(now);
        if (billing === "annual") next.setFullYear(next.getFullYear() + 1);
        else next.setMonth(next.getMonth() + 1);

        const successBase = {
          paystackReference: data.reference || reference,
          paystackPaidAt: data.paidAt || null,
          paystackCurrency: data.currency || "ZAR",
          lastPaymentReference: data.reference || reference,
        
          paystackAuthorizationCode: data.authorization?.authorization_code || null,
          paystackCustomerCode: data.customer?.customer_code || null,
          paystackAuthorizationReusable: data.authorization?.reusable ?? null,
          paystackAuthorizationLast4: data.authorization?.last4 ?? null,
          paystackAuthorizationExpMonth: data.authorization?.exp_month ?? null,
          paystackAuthorizationExpYear: data.authorization?.exp_year ?? null,
        
          amountUsd: Number(meta?.amountUsd || 0),
          billingEmail: currentUser.email,
        
          renewalAt: Timestamp.fromDate(next),
          currentPeriodStart: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        const successPayload = { ...successBase };
        
        // ✅ If upgrade payment is ongoing, update only UPGRADE fields (don’t touch current plan)
        if (isUpgradeFlow) {
          successPayload.upgradePlanStatus = "success";
          successPayload.planStatus = "success";
          successPayload.plan = "paid";
          successPayload.planKey = verifiedPlanKey;
          // Keep upgrade metadata so PaymentOutcome can activate later
          successPayload.upgradePaystackReference = data.reference || reference;
          // (Optional) if you store upgradePlanKey/upgradeBillingCycle already, don’t overwrite here
        } 
        // ✅ Otherwise treat it as a NEW PURCHASE flow
        else if (isNewPurchaseFlow) {
          successPayload.planStatus = "success";
          successPayload.plan = "paid";
          successPayload.planKey = verifiedPlanKey;
        } 
        // ✅ Fallback: if neither status says payment-ongoing, don’t accidentally downgrade/overwrite
        else {
          successPayload.planStatusSetBy = "PaymentCallBack: success (no matching flow)";
        }
        
        await updateDoc(settingsRef, successPayload);

      } catch (e) {
        const msg = e?.message || "Something went wrong.";
        setError(msg);
        setPlanStatus("failed");

        // Best effort: record error in Firestore (without overwriting success)
        try {
          if (settingsRef) {
            const snap = await getDoc(settingsRef);
            const existing = snap.exists() ? snap.data() : {};
            const currentStatus = existing?.planStatus;

            // Only mark failed if it wasn't already successful
            if (currentStatus !== "success") {
              await updateDoc(settingsRef, {
                planStatus: "failed",
                planStatusSetBy: "PaymentCallBack: catch",
                updatedAt: serverTimestamp(),
              });
            } else {
              await updateDoc(settingsRef, {
                planStatusSetBy: "PaymentCallBack: catch (ignored because already success)",
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (_) {}
      } finally {
        setBusy(false);
      }
    };

    run();
  }, [currentUser, loading, reference, VERIFY_URL, settingsRef]);

  console.log(busy, statusMsg, error, planStatus, planKey);

  return (
    <main className="home">
      <section className="checkout payment-callback">
        <div className="checkout-header">
          <h2>
            Processing <span className="gradient-text">Payment</span>
          </h2>
          <p className="checkout-subtitle">
            We’re finalising your payment details. Please wait while we redirect you.
          </p>
        </div>
  
        <div className="checkout-grid payment-grid">
          <div className="checkout-card featured payment-card redirect-card">
  
            <div className="redirect-loader">
              <div className="spinner" />
              <p className="redirect-title">Redirecting...</p>
              <p className="redirect-text">
                This usually takes just a few seconds.
              </p>
            </div>
  
            <div className="redirect-actions">
              <button
                className="primary-btn"
                onClick={() => navigate("/payment-outcome", { replace: true })}
              >
                Continue manually
              </button>
  
              <button
                className="secondary-btn"
                onClick={() => navigate("/pricing", { replace: true })}
              >
                Back to pricing
              </button>
            </div>
  
            <p className="tiny redirect-footnote">
              If nothing happens automatically, click “Continue manually”.
            </p>
  
          </div>
        </div>
      </section>
    </main>
  );
};

export default PaymentCallBack;
