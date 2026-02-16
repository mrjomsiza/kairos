// functions/index.js
const admin = require("firebase-admin");
admin.initializeApp();

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

// ✅ Admin Firestore helpers
const { Timestamp, FieldValue, FieldPath } = require("firebase-admin/firestore");

// ✅ Define secrets (must exist in Firebase secrets store)
const PAYSTACK_SECRET_KEY = defineSecret("PAYSTACK_SECRET_KEY");
const FX_API_KEY = defineSecret("FX_API_KEY");
const PAYSTACK_CALLBACK_URL = defineSecret("PAYSTACK_CALLBACK_URL");

function cors(res) {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");
}

// ================================
// ✅ USD plan catalog (server truth)
// ================================
const USD_PLANS = {
  free: { monthly: 0, annual: 0 },
  startup: { monthly: 5, annual: 5 * 10 },
  business: { monthly: 20, annual: 20 * 10 },
  agency: { monthly: 50, annual: 50 * 10 },
};

function getUsdAmountForPlan(planKey, billingCycle) {
  const key = String(planKey || "free").toLowerCase();
  const cycle = String(billingCycle || "monthly").toLowerCase();
  const plan = USD_PLANS[key] || USD_PLANS.free;
  return cycle === "annual" ? Number(plan.annual) : Number(plan.monthly);
}

// ---- Simple in-memory cache (reduces FX API calls) ----
const fxCache = new Map(); // key "USD_ZAR" -> { rate, fetchedAt, expiresAt }

async function fetchFxRate(from, to, fxApiKey) {
  const key = `${from}_${to}`;
  const now = Date.now();

  const cached = fxCache.get(key);
  if (cached && cached.expiresAt > now) return cached;

  // ExchangeRate-API format (v6)
  const url = `https://v6.exchangerate-api.com/v6/${fxApiKey}/latest/${from}`;
  const resp = await fetch(url);
  const data = await resp.json();

  if (!resp.ok || data.result !== "success") {
    throw new Error(data["error-type"] || "FX rate fetch failed");
  }

  const rate = data?.conversion_rates?.[to];
  if (!rate) throw new Error(`FX rate missing for ${from}->${to}`);

  const entry = {
    rate: Number(rate),
    fetchedAt: new Date().toISOString(),
    expiresAt: now + 10 * 60 * 1000, // 10 minutes cache
  };

  fxCache.set(key, entry);
  return entry;
}

function addOneBillingPeriod(date, billingCycle) {
  const d = new Date(date);
  const cycle = String(billingCycle || "monthly").toLowerCase();
  if (cycle === "annual") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1); // default monthly
  return d;
}

async function chargeAuthorization({ paystackSecret, email, authorizationCode, amountKobo, metadata }) {
  const payload = {
    authorization_code: authorizationCode,
    email,
    amount: amountKobo,
    currency: "ZAR",
    metadata,
  };

  const resp = await fetch("https://api.paystack.co/transaction/charge_authorization", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${paystackSecret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await resp.json();
  return { ok: resp.ok && data?.status === true, data };
}

// ============================================
// 0) Verify endpoint (unchanged)
// ============================================
exports.verifyPaystackPayment = onRequest(
  {
    region: "us-central1",
    secrets: [PAYSTACK_SECRET_KEY],
  },
  async (req, res) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

    try {
      const reference = String(req.query.reference || "").trim();
      if (!reference) return res.status(400).json({ error: "Missing reference" });

      const secret = PAYSTACK_SECRET_KEY.value();
      if (!secret) throw new Error("Missing PAYSTACK_SECRET_KEY on server");

      const resp = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${secret}` },
        }
      );

      const data = await resp.json();
      if (!resp.ok || !data.status) {
        return res.status(400).json({ error: data.message || "Verify failed", details: data });
      }

      return res.json({
        status: data.data.status,
        reference: data.data.reference,
        amount: data.data.amount, // in kobo
        currency: data.data.currency,
        customer: data.data.customer,
        metadata: data.data.metadata,
        paidAt: data.data.paid_at,
        authorization: data.data.authorization,
      });
    } catch (e) {
      return res.status(500).json({ error: e.message || "Server error" });
    }
  }
);

// ============================================
// 1) FX endpoint (unchanged)
// ============================================
exports.getFxRate = onRequest(
  {
    region: "us-central1",
    secrets: [FX_API_KEY],
  },
  async (req, res) => {
    cors(res);
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

    try {
      const from = String(req.query.from || "USD").toUpperCase();
      const to = String(req.query.to || "ZAR").toUpperCase();

      const fxApiKey = FX_API_KEY.value();
      if (!fxApiKey) throw new Error("Missing FX_API_KEY on server");

      const out = await fetchFxRate(from, to, fxApiKey);
      return res.json({ from, to, rate: out.rate, fetchedAt: out.fetchedAt });
    } catch (e) {
      return res.status(500).json({ error: e.message || "FX error" });
    }
  }
);

// ============================================
// 2) Paystack checkout initializer (as you had)
// ============================================
exports.createPaystackCheckout = onRequest(
  {
    region: "us-central1",
    secrets: [PAYSTACK_SECRET_KEY, FX_API_KEY, PAYSTACK_CALLBACK_URL],
  },
  async (req, res) => {
    cors(res);
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    // --- Server-enforced credits pricing (USD) ---
    const usdForCredits = (creditsQty) => {
      const c = Number(creditsQty);
      if (!Number.isFinite(c) || c <= 0) return 0;

      const basePerCredit = 0.2;
      let discount = 0;

      if (c >= 500) discount = 0.40;
      else if (c >= 250) discount = 0.30;
      else if (c >= 100) discount = 0.25;
      else if (c >= 50) discount = 0.20;
      else if (c >= 25) discount = 0.10;

      const raw = c * basePerCredit;
      const discounted = raw * (1 - discount);

      return Math.round(discounted * 100) / 100;
    };

    try {
      const body = req.body || {};

      const email = String(body.email || "").trim();
      const uid = String(body.uid || "").trim();

      const purchaseType = String(body.purchaseType || "subscription").toLowerCase(); // "subscription" | "credits"
      const planKey = String(body.planKey || "").trim();
      const billing = String(body.billing || "").trim();
      const creditsQty = body.creditsQty;

      let amountUsd = body.amountUsd;

      const chargeCurrency = String(body.chargeCurrency || "ZAR").toUpperCase();
      const amountZarFromClient = body.amountZar;

      if (!email || !uid) {
        return res.status(400).json({ error: "Missing required fields: email, uid" });
      }

      if (chargeCurrency !== "ZAR") {
        return res.status(400).json({ error: "Only ZAR is supported for Paystack charges in this project." });
      }

      if (purchaseType === "subscription") {
        if (!planKey || !billing || amountUsd == null) {
          return res.status(400).json({ error: "Missing required fields for subscription: planKey, billing, amountUsd" });
        }
      } else if (purchaseType === "credits") {
        const qty = Number(creditsQty);
        if (!Number.isFinite(qty) || qty <= 0) {
          return res.status(400).json({ error: "Missing/invalid required fields for credits: creditsQty" });
        }
        amountUsd = usdForCredits(qty);
        if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
          return res.status(400).json({ error: "Could not compute USD amount for credits purchase." });
        }
      } else {
        return res.status(400).json({ error: "Invalid purchaseType. Use 'subscription' or 'credits'." });
      }

      const paystackSecret = PAYSTACK_SECRET_KEY.value();
      if (!paystackSecret) throw new Error("Missing PAYSTACK_SECRET_KEY on server");

      const callbackUrl = PAYSTACK_CALLBACK_URL.value() || "http://localhost:3000/payment-callback";

      // ---- Decide amount in ZAR (server-side compute) ----
      let amountZar = Number(amountZarFromClient);
      let fxRateUsed = null;
      let fxFetchedAt = null;
      let computedBy = "server";

      const fxApiKey = FX_API_KEY.value();
      if (!fxApiKey) throw new Error("Missing FX_API_KEY on server");

      const fx = await fetchFxRate("USD", "ZAR", fxApiKey);
      fxRateUsed = fx.rate;
      fxFetchedAt = fx.fetchedAt;

      amountZar = Number(amountUsd) * fx.rate;

      const amount = Math.round(Number(amountZar) * 100);
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: "Invalid amount computed for Paystack charge." });
      }

      const metadata = {
        uid,
        purchaseType,
        amountUsd: Number(amountUsd),
        amountZar: Number(amountZar),
        chargeCurrency: "ZAR",
        fxRateUsdZar: fxRateUsed,
        fxFetchedAt: fxFetchedAt,
        computedBy,
        displayCurrency: body.displayCurrency || null,
        source: "kairos-web",
      };

      if (purchaseType === "subscription") {
        metadata.planKey = planKey;
        metadata.billing = billing;
      }

      if (purchaseType === "credits") {
        metadata.creditsQty = Number(creditsQty);
        metadata.tokens = Number(creditsQty) * 1000;
      }

      const payload = {
        email,
        amount,
        currency: "ZAR",
        callback_url: callbackUrl,
        metadata,
      };

      const resp = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await resp.json();

      if (!resp.ok || !data.status) {
        return res.status(400).json({
          error: data.message || "Paystack init failed",
          details: data,
        });
      }

      return res.json({
        authorization_url: data.data.authorization_url,
        reference: data.data.reference,

        chargedCurrency: "ZAR",
        chargedAmountKobo: amount,
        chargedAmountZar: Number(amountZar),

        fxRateUsdZar: fxRateUsed,
        fxFetchedAt: fxFetchedAt,
        computedBy,
        purchaseType,
        amountUsd: Number(amountUsd),
      });
    } catch (e) {
      return res.status(500).json({ error: e.message || "Server error" });
    }
  }
);

// ======================================================
// ✅ 3) Charge saved authorization (UPDATED for scheduling)
// - Computes amountUsd server-side based on current plan OR scheduled change
// - If a scheduled change exists, charges the scheduled plan amount
// - On success: applies scheduled plan change + clears scheduled fields
// ======================================================
exports.chargeSavedAuthorization = onRequest(
  {
    region: "us-central1",
    secrets: [PAYSTACK_SECRET_KEY, FX_API_KEY],
  },
  async (req, res) => {
    cors(res);
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    try {
      const { uid } = req.body || {};
      if (!uid) {
        return res.status(400).json({ error: "Missing uid" });
      }

      const paystackSecret = PAYSTACK_SECRET_KEY.value();
      if (!paystackSecret) throw new Error("Missing PAYSTACK_SECRET_KEY on server");

      const fxApiKey = FX_API_KEY.value();
      if (!fxApiKey) throw new Error("Missing FX_API_KEY on server");

      const settingsRef = admin.firestore().doc(`users/${uid}/settings/main`);
      const snap = await settingsRef.get();
      if (!snap.exists) return res.status(404).json({ error: "Settings not found" });

      const settings = snap.data() || {};
      const email = settings?.billingEmail || settings?.email || settings?.paystackEmail;
      const authorizationCode = settings?.paystackAuthorizationCode;

      if (!email) return res.status(400).json({ error: "Missing customer email in settings" });
      if (!authorizationCode) return res.status(400).json({ error: "Missing paystackAuthorizationCode in settings" });

      const currentPlanKey = String(settings?.planKey || "free").toLowerCase();
      const currentBillingCycle = String(settings?.billingCycle || "monthly").toLowerCase();

      const scheduledType = String(settings?.scheduledPlanChangeType || "").toLowerCase(); // downgrade|upgrade|""
      const scheduledPlanKey = String(settings?.scheduledPlanKey || "").toLowerCase();
      const scheduledBillingCycle = String(settings?.scheduledBillingCycle || "").toLowerCase();

      const hasScheduledChange =
        (scheduledType === "downgrade" || scheduledType === "upgrade") &&
        !!scheduledPlanKey &&
        (scheduledBillingCycle === "monthly" || scheduledBillingCycle === "annual");

      const chargePlanKey = hasScheduledChange ? scheduledPlanKey : currentPlanKey;
      const chargeBillingCycle = hasScheduledChange ? scheduledBillingCycle : currentBillingCycle;

      const amountUsd = getUsdAmountForPlan(chargePlanKey, chargeBillingCycle);
      if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
        return res.status(400).json({ error: "Invalid computed amountUsd for charge" });
      }

      const fx = await fetchFxRate("USD", "ZAR", fxApiKey);
      const amountZar = Number(amountUsd) * fx.rate;
      const amountKobo = Math.round(Number(amountZar) * 100);

      if (!Number.isFinite(amountKobo) || amountKobo <= 0) {
        return res.status(400).json({ error: "Invalid computed charge amount" });
      }

      const { ok, data } = await chargeAuthorization({
        paystackSecret,
        email,
        authorizationCode,
        amountKobo,
        metadata: {
          uid,
          chargePlanKey,
          chargeBillingCycle,
          scheduledType: hasScheduledChange ? scheduledType : null,
          currentPlanKey,
          currentBillingCycle,
          amountUsd,
          fxRateUsdZar: fx.rate,
          fxFetchedAt: fx.fetchedAt,
          source: "kairos-recurring-manual",
        },
      });

      if (!ok) {
        await settingsRef.set(
          {
            planStatus: "past_due",
            lastRecurringChargeStatus: "failed",
            lastRecurringChargeMessage: data?.message || "Charge failed",
            lastRecurringChargeDetails: data || null,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        return res.status(400).json({
          error: data?.message || "Charge authorization failed",
          paystackStatus: data?.data?.status || null,
          gatewayResponse: data?.data?.gateway_response || null,
          details: data,
        });
      }

      const nextRenewal = addOneBillingPeriod(new Date(), chargeBillingCycle);

      const successUpdate = {
        plan: amountUsd > 0 ? "paid" : "free",
        planStatus: "active",
        amountUsd,
        billingCycle: chargeBillingCycle,
        planKey: hasScheduledChange ? chargePlanKey : currentPlanKey,

        lastRecurringChargeStatus: "success",
        lastRecurringChargeReference: data?.data?.reference || null,
        lastRecurringChargeAt: FieldValue.serverTimestamp(),

        renewalAt: Timestamp.fromDate(nextRenewal),
        updatedAt: FieldValue.serverTimestamp(),
      };

      // Apply + clear scheduled fields ONLY if we used them
      if (hasScheduledChange) {
        successUpdate.scheduledPlanChangeType = null;
        successUpdate.scheduledPlanKey = null;
        successUpdate.scheduledBillingCycle = null;
        successUpdate.scheduledAmountUsd = null;
        successUpdate.scheduledEffectiveAt = null;
      }

      await settingsRef.set(successUpdate, { merge: true });

      return res.json({
        status: "success",
        reference: data?.data?.reference,
        chargedAmountKobo: amountKobo,
        chargedAmountZar: Number((amountKobo / 100).toFixed(2)),
        fxRateUsdZar: fx.rate,
        fxFetchedAt: fx.fetchedAt,
        chargedPlanKey: chargePlanKey,
        chargedBillingCycle: chargeBillingCycle,
        appliedScheduledChange: hasScheduledChange,
      });
    } catch (e) {
      return res.status(500).json({ error: e.message || "Server error" });
    }
  }
);

// ======================================================
// ✅ 4) Daily renewals (UPDATED for scheduled downgrade/upgrade)
// - Charges scheduled plan if present
// - On success applies scheduled plan + clears scheduled fields
// ======================================================
exports.runDailyRenewals = onSchedule(
  {
    region: "us-central1",
    schedule: "every day 03:00",
    timeZone: "Africa/Johannesburg",
    secrets: [PAYSTACK_SECRET_KEY, FX_API_KEY],
  },
  async () => {
    const db = admin.firestore();

    const paystackSecret = PAYSTACK_SECRET_KEY.value();
    if (!paystackSecret) throw new Error("Missing PAYSTACK_SECRET_KEY on server");

    const fxApiKey = FX_API_KEY.value();
    if (!fxApiKey) throw new Error("Missing FX_API_KEY on server");

    const now = new Date();
    const nowTs = Timestamp.fromDate(now);

    const settingsColGroup = db.collectionGroup("settings");

    // ✅ main docs only + due now
    const snap = await settingsColGroup
      .where(FieldPath.documentId(), "==", "main")
      .where("plan", "==", "paid")
      .where("planStatus", "==", "active")
      .where("renewalAt", "<=", nowTs)
      .limit(200)
      .get();

    if (snap.empty) {
      console.log("✅ No renewals due today.");
      return;
    }

    // Fetch FX once per run (USD->ZAR)
    const fx = await fetchFxRate("USD", "ZAR", fxApiKey);

    let okCount = 0;
    let failCount = 0;

    for (const docSnap of snap.docs) {
      const settings = docSnap.data() || {};

      // settings doc path: users/{uid}/settings/main
      const docPath = docSnap.ref.path;
      const match = docPath.match(/^users\/([^/]+)\/settings\/main$/);
      const uid = match?.[1];

      if (!uid) {
        console.warn("⚠️ Could not parse uid from settings path:", docPath);
        continue;
      }

      const billingEmail = settings?.billingEmail || settings?.email || settings?.paystackEmail;
      const authorizationCode = settings?.paystackAuthorizationCode;

      if (!billingEmail || !authorizationCode) {
        failCount++;
        await docSnap.ref.set(
          {
            planStatus: "past_due",
            lastRecurringChargeStatus: "failed",
            lastRecurringChargeMessage: "Missing billingEmail or paystackAuthorizationCode",
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        continue;
      }

      // Current plan
      const currentPlanKey = String(settings?.planKey || "free").toLowerCase();
      const currentBillingCycle = String(settings?.billingCycle || "monthly").toLowerCase();

      // Scheduled change (downgrade/upgrade)
      const scheduledType = String(settings?.scheduledPlanChangeType || "").toLowerCase();
      const scheduledPlanKey = String(settings?.scheduledPlanKey || "").toLowerCase();
      const scheduledBillingCycle = String(settings?.scheduledBillingCycle || "").toLowerCase();

      const hasScheduledChange =
        (scheduledType === "downgrade" || scheduledType === "upgrade") &&
        !!scheduledPlanKey &&
        (scheduledBillingCycle === "monthly" || scheduledBillingCycle === "annual");

      // ✅ Decide what to CHARGE today
      const chargePlanKey = hasScheduledChange ? scheduledPlanKey : currentPlanKey;
      const chargeBillingCycle = hasScheduledChange ? scheduledBillingCycle : currentBillingCycle;

      const amountUsd = getUsdAmountForPlan(chargePlanKey, chargeBillingCycle);
      if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
        failCount++;
        await docSnap.ref.set(
          {
            planStatus: "past_due",
            lastRecurringChargeStatus: "failed",
            lastRecurringChargeMessage: `Invalid amountUsd computed for ${chargePlanKey}/${chargeBillingCycle}`,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        continue;
      }

      const amountZar = amountUsd * fx.rate;
      const amountKobo = Math.round(amountZar * 100);

      const { ok, data } = await chargeAuthorization({
        paystackSecret,
        email: billingEmail,
        authorizationCode,
        amountKobo,
        metadata: {
          uid,
          chargePlanKey,
          chargeBillingCycle,
          scheduledType: hasScheduledChange ? scheduledType : null,
          currentPlanKey,
          currentBillingCycle,
          amountUsd,
          fxRateUsdZar: fx.rate,
          fxFetchedAt: fx.fetchedAt,
          source: "kairos-daily-renewal",
        },
      });

      if (!ok) {
        failCount++;
        await docSnap.ref.set(
          {
            planStatus: "past_due",
            lastRecurringChargeStatus: "failed",
            lastRecurringChargeMessage: data?.message || "Charge failed",
            lastRecurringChargeDetails: data || null,
            lastRecurringChargeAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        continue;
      }

      // ✅ Success: move renewal date forward based on the plan being charged
      const nextRenewal = addOneBillingPeriod(now, chargeBillingCycle);

      okCount++;

      const successUpdate = {
        plan: amountUsd > 0 ? "paid" : "free",
        planStatus: "active",

        // ✅ If scheduled change existed, APPLY it now
        planKey: hasScheduledChange ? chargePlanKey : currentPlanKey,
        billingCycle: hasScheduledChange ? chargeBillingCycle : currentBillingCycle,

        lastRecurringChargeStatus: "success",
        lastRecurringChargeReference: data?.data?.reference || null,
        lastRecurringChargeAt: FieldValue.serverTimestamp(),

        amountUsd, // keep in sync with the effective plan for next renewal
        renewalAt: Timestamp.fromDate(nextRenewal),

        updatedAt: FieldValue.serverTimestamp(),
      };

      if (hasScheduledChange) {
        successUpdate.scheduledPlanChangeType = null;
        successUpdate.scheduledPlanKey = null;
        successUpdate.scheduledBillingCycle = null;
        successUpdate.scheduledAmountUsd = null;
        successUpdate.scheduledEffectiveAt = null;
      }

      await docSnap.ref.set(successUpdate, { merge: true });
    }

    console.log(`✅ Daily renewals done. success=${okCount} failed=${failCount}`);
  }
);


exports.testRenewalForUser = onRequest(
  {
    region: "us-central1",
    secrets: [PAYSTACK_SECRET_KEY, FX_API_KEY],
  },
  async (req, res) => {
    cors(res);
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    try {
      const { uid } = req.body || {};
      if (!uid) return res.status(400).json({ error: "Missing uid" });

      // Reuse your existing endpoint (same logic)
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const resp = await fetch(`${baseUrl}/chargeSavedAuthorization`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid }),
      });

      const data = await resp.json();
      return res.status(resp.status).json(data);
    } catch (e) {
      return res.status(500).json({ error: e.message || "Server error" });
    }
  }
);
