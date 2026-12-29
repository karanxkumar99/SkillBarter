"use client";

import { useEffect, useState } from "react";
import { Bell, Lock, Save, Shield, User } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import ProfilePhotoUploader from "@/components/ui/ProfilePhotoUploader";
import { validatePassword } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function SettingsPage() {
  const { user, isPreviewMode, updateUserProfile, showToast, logout } = useAuth();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    college_name: user?.college_name || "",
    branch_year: user?.branch_year || "",
    bio: user?.bio || "",
    avatar_url: user?.avatar_url || null,
  });

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwdError, setPwdError] = useState("");

  const [notifications, setNotifications] = useState({
    meeting_reminders: true,
    exchange_updates: true,
    worker_updates: true,
  });

  useEffect(() => {
    if (isPreviewMode) return;
    api.notifications
      .getPreferences()
      .then((prefs) => {
        if (prefs) {
          setNotifications({
            meeting_reminders: Boolean(prefs.meeting_reminders),
            exchange_updates: Boolean(prefs.exchange_updates),
            worker_updates: Boolean(prefs.worker_updates),
          });
        }
      })
      .catch(() => {});
  }, [isPreviewMode]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.full_name.trim()) {
      showToast("Full name cannot be empty.", "error");
      return;
    }
    try {
      if (!isPreviewMode) {
        await api.profile.update(profile);
      }
      updateUserProfile(profile);
      showToast("Profile updated successfully.");
    } catch (err) {
      showToast(err.message || "Could not update profile.", "error");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError("");
    if (!passwords.current_password) {
      setPwdError("Enter your current password.");
      return;
    }
    const err = validatePassword(passwords.new_password);
    if (err) {
      setPwdError(err);
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      setPwdError("New passwords do not match.");
      return;
    }
    try {
      if (!isPreviewMode) {
        await api.auth.changePassword({
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        });
        showToast("Password changed successfully.");
      } else {
        showToast(
          "Password validation passed (live change requires backend auth API).",
          "info"
        );
      }
      setPasswords({ current_password: "", new_password: "", confirm_password: "" });
    } catch (apiErr) {
      setPwdError(apiErr.message || "Failed to update password.");
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your student profile, password, and notification preferences."
    >
      <div className="max-w-3xl space-y-6">
        {/* Edit Profile */}
        <section className="card p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-line pb-4">
            <User className="h-4 w-4 text-forest-600" />
            <h2 className="text-base font-semibold text-ink">Profile Information</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-5">
            <ProfilePhotoUploader
              name={profile.full_name || user?.full_name || "Student"}
              currentPhotoUrl={profile.avatar_url}
              onSavePhoto={async (dataUrl, file) => {
                if (!isPreviewMode) {
                  const res = await api.profile.uploadPhoto(file);
                  const serverUrl = res?.avatar_url;
                  if (!serverUrl) throw new Error("Backend did not return avatar_url.");
                  setProfile((prev) => ({ ...prev, avatar_url: serverUrl }));
                  updateUserProfile({ avatar_url: serverUrl });
                  showToast("Profile photo uploaded to server.");
                } else {
                  setProfile((prev) => ({ ...prev, avatar_url: dataUrl }));
                  updateUserProfile({ avatar_url: dataUrl });
                  showToast("Profile photo updated locally.");
                }
              }}
              onRemovePhoto={async () => {
                if (!isPreviewMode) {
                  await api.profile.removePhoto();
                }
                setProfile((prev) => ({ ...prev, avatar_url: null }));
                updateUserProfile({ avatar_url: null });
                showToast("Profile photo removed.", "info");
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="s-name" className="label">
                  Full Name
                </label>
                <input
                  id="s-name"
                  type="text"
                  className="input"
                  value={profile.full_name}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, full_name: e.target.value }))
                  }
                />
              </div>
              <div>
                <label htmlFor="s-email" className="label">
                  College Email (Verified)
                </label>
                <input
                  id="s-email"
                  type="email"
                  disabled
                  className="input"
                  value={user?.college_email || ""}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="s-college" className="label">
                  College Name
                </label>
                <input
                  id="s-college"
                  type="text"
                  className="input"
                  value={profile.college_name}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, college_name: e.target.value }))
                  }
                />
              </div>
              <div>
                <label htmlFor="s-branch" className="label">
                  Branch &amp; Year
                </label>
                <input
                  id="s-branch"
                  type="text"
                  className="input"
                  value={profile.branch_year}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, branch_year: e.target.value }))
                  }
                />
              </div>
            </div>

            <div>
              <label htmlFor="s-bio" className="label">
                Bio
              </label>
              <textarea
                id="s-bio"
                rows={3}
                className="input resize-none"
                placeholder="Tell fellow students what you love teaching and learning…"
                value={profile.bio}
                onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn-primary">
                <Save className="h-4 w-4" />
                Save Profile
              </button>
            </div>
          </form>
        </section>

        {/* Change Password */}
        <section className="card p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-line pb-4">
            <Lock className="h-4 w-4 text-forest-600" />
            <h2 className="text-base font-semibold text-ink">Change Password</h2>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="p-current" className="label">
                Current Password
              </label>
              <input
                id="p-current"
                type="password"
                className="input"
                value={passwords.current_password}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, current_password: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-new" className="label">
                  New Password
                </label>
                <input
                  id="p-new"
                  type="password"
                  className="input"
                  placeholder="Min 8 chars, A–Z, 0–9"
                  value={passwords.new_password}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, new_password: e.target.value }))
                  }
                />
              </div>
              <div>
                <label htmlFor="p-confirm" className="label">
                  Confirm New Password
                </label>
                <input
                  id="p-confirm"
                  type="password"
                  className="input"
                  value={passwords.confirm_password}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, confirm_password: e.target.value }))
                  }
                />
              </div>
            </div>

            {pwdError && (
              <p className="rounded-lg border border-brick-100 bg-brick-50 px-3 py-2 text-xs font-medium text-brick-600">
                {pwdError}
              </p>
            )}

            <div className="flex justify-end">
              <button type="submit" className="btn-secondary">
                Update Password
              </button>
            </div>
          </form>
        </section>

        {/* Notification Preferences */}
        <section className="card p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-line pb-4">
            <Bell className="h-4 w-4 text-forest-600" />
            <h2 className="text-base font-semibold text-ink">
              Notification Preferences
            </h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-forest-200 bg-forest-50/50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  Critical security emails (Always enabled)
                </p>
                <p className="text-xs text-ink-secondary">
                  OTP verification codes, password change alerts, and certificate approvals cannot be disabled.
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label="Critical security emails always enabled"
                className="h-4 w-4 shrink-0 rounded border-line-strong text-forest-600 opacity-70"
              />
            </div>

            {[
              {
                key: "meeting_reminders",
                label: "Meeting reminders",
                desc: "Receive 24-hour and 1-hour reminders before scheduled learning sessions.",
              },
              {
                key: "exchange_updates",
                label: "Skill exchange activity updates",
                desc: "Emails for new barter requests, acceptances, rejections, and mutual approvals.",
              },
              {
                key: "worker_updates",
                label: "Worker task updates",
                desc: "Task assignment and status emails (where applicable).",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-paper/50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{item.label}</p>
                  <p className="text-xs text-ink-secondary">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  onChange={async () => {
                    const next = { ...notifications, [item.key]: !notifications[item.key] };
                    setNotifications(next);
                    if (!isPreviewMode) {
                      try {
                        await api.notifications.updatePreferences(next);
                        showToast("Notification preferences saved.");
                      } catch (err) {
                        setNotifications(notifications);
                        showToast(err.message || "Could not save preferences.", "error");
                      }
                    } else {
                      showToast("Notification preference saved locally.", "info");
                    }
                  }}
                  className="h-4 w-4 shrink-0 rounded border-line-strong text-forest-600 focus:ring-forest-500"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Account Settings */}
        <section className="card p-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-line pb-4">
            <Shield className="h-4 w-4 text-ink-secondary" />
            <h2 className="text-base font-semibold text-ink">Account Settings</h2>
          </div>
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-ink">Sign out of this device</p>
              <p className="text-xs text-ink-secondary">
                Clears your active session token or local preview session.
              </p>
            </div>
            <button type="button" onClick={logout} className="btn-danger text-xs">
              Log out
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
