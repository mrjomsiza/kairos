import { useMemo, useState } from "react";
import {
  sendPasswordResetEmail,
  updatePassword,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
  signOut,
} from "firebase/auth";
import { auth } from "../../firebase"; // ✅ adjust if your Profile.jsx sits elsewhere

function SecurityView({ userId, userData }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Change password inputs (optional)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const email = useMemo(() => auth.currentUser?.email || userData?.email || "", [userData]);

  const safeSet = (type, text) => {
    if (type === "msg") setMsg(text);
    if (type === "err") setErr(text);
  };

  const clearAlerts = () => {
    setMsg("");
    setErr("");
  };

  // ✅ Reset password (sends email)
  const handleResetPassword = async () => {
    clearAlerts();
    if (!email) {
      safeSet("err", "No email found for this account.");
      return;
    }

    try {
      setBusy(true);
      await sendPasswordResetEmail(auth, email);
      safeSet("msg", `Password reset email sent to ${email}`);
    } catch (e) {
      safeSet("err", e?.message || "Failed to send reset email.");
    } finally {
      setBusy(false);
    }
  };

  // ✅ Re-auth helper for sensitive actions (update password / delete account)
  const reauthIfPossible = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("No authenticated user found.");

    // If user signed in with email/password, we can reauth using currentPassword.
    const providerId = user.providerData?.[0]?.providerId;

    if (providerId === "password") {
      if (!currentPassword) {
        throw new Error("Please enter your current password to confirm.");
      }
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      return;
    }

    // If Google/other provider: reauth needs a popup flow.
    // Keep it simple: show a message so you can implement later.
    throw new Error(
      "To change password or delete account for Google sign-in, please re-login with Google (reauth popup) first."
    );
  };

  // ✅ Change password (requires recent login)
  const handleChangePassword = async () => {
    clearAlerts();

    if (!newPassword || newPassword.length < 6) {
      safeSet("err", "New password must be at least 6 characters.");
      return;
    }

    try {
      setBusy(true);
      await reauthIfPossible();
      await updatePassword(auth.currentUser, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      safeSet("msg", "Password updated successfully.");
    } catch (e) {
      safeSet("err", e?.message || "Failed to update password.");
    } finally {
      setBusy(false);
    }
  };

  // ✅ Sign out (this device)
  const handleSignOut = async () => {
    clearAlerts();
    try {
      setBusy(true);
      await signOut(auth);
      safeSet("msg", "Signed out.");
    } catch (e) {
      safeSet("err", e?.message || "Failed to sign out.");
    } finally {
      setBusy(false);
    }
  };

  /**
   * ✅ Sign out of all devices
   * Real way: revoke refresh tokens via Admin SDK (Cloud Function) -> forces re-login everywhere.
   * Client-only apps cannot reliably do this.
   * For now: show a message + sign out locally.
   */
  const handleSignOutAllDevices = async () => {
    clearAlerts();
    try {
      setBusy(true);

      // TODO (backend): call a Cloud Function like `revokeTokens` for auth.currentUser.uid
      // await httpsCallable(functions, "revokeTokens")({ uid: auth.currentUser.uid });

      await signOut(auth);
      safeSet(
        "msg",
        "Signed out on this device. To sign out everywhere, add a Cloud Function to revoke tokens (I can help you with that next)."
      );
    } catch (e) {
      safeSet("err", e?.message || "Failed to sign out of all devices.");
    } finally {
      setBusy(false);
    }
  };

  // ✅ Delete account (requires recent login)
  const handleDeleteAccount = async () => {
    clearAlerts();
    const user = auth.currentUser;
    if (!user) {
      safeSet("err", "No authenticated user found.");
      return;
    }

    const ok = window.confirm(
      "This will permanently delete your account. This cannot be undone. Continue?"
    );
    if (!ok) return;

    try {
      setBusy(true);
      await reauthIfPossible();
      await deleteUser(user);

      safeSet("msg", "Account deleted.");
    } catch (e) {
      safeSet("err", e?.message || "Failed to delete account.");
    } finally {
      setBusy(false);
    }
  };

  const providerLabel =
    auth.currentUser?.providerData?.[0]?.providerId === "password"
      ? "Email & Password"
      : auth.currentUser?.providerData?.[0]?.providerId || "Unknown";

  return (
    <div className="profile-view">
      <h2>Security</h2>

      {(msg || err) && (
        <div className={`security-alert ${err ? "error" : "success"}`}>
          {err || msg}
        </div>
      )}

      <div className="security-card">
        <h3>Account</h3>

        <div className="security-row">
          <span>Email</span>
          <strong>{email || "—"}</strong>
        </div>

        <div className="security-row">
          <span>Sign-in method</span>
          <strong>{providerLabel}</strong>
        </div>
      </div>

      <div className="security-card">
        <h3>Password</h3>

        <button className="danger-outline-btn" onClick={handleResetPassword} disabled={busy}>
          {busy ? "Please wait..." : "Send password reset email"}
        </button>

        {/* If you only want reset-email and not change-password UI, you can remove this block */}
        <div className="security-form">
          <input
            type="password"
            placeholder="Current password (required for email sign-in)"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={busy}
          />
          <input
            type="password"
            placeholder="New password (min 6 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={busy}
          />

          <button className="save-profile" onClick={handleChangePassword} disabled={busy}>
            {busy ? "Saving..." : "Update password"}
          </button>
        </div>
      </div>

      <div className="security-card">
        <h3>Sessions</h3>

        <button className="save-profile" onClick={handleSignOut} disabled={busy}>
          Sign out (this device)
        </button>

        <button className="danger-outline-btn" onClick={handleSignOutAllDevices} disabled={busy}>
          Sign out of all devices
        </button>
      </div>

      <div className="security-card">
        <h3>Danger zone</h3>
        <button className="danger-btn" onClick={handleDeleteAccount} disabled={busy}>
          Delete account
        </button>
      </div>
    </div>
  );
}
