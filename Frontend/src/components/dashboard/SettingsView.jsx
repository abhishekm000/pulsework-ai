import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  changePassword,
  getLoginHistory,
  getSessions,
  revokeSession,
  updateProfile,
  uploadAvatar,
} from "../../services/authService";
import { getAiConfig, updateAiConfig } from "../../services/aiService";
import {
  createAutomationRule,
  deleteAutomationRule,
  getAutomationLogs,
  getAutomationRules,
  runAutomationsNow,
  toggleAutomationRule,
} from "../../services/workspaceService";

function SettingsView() {
  const { user, isAdmin, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profileMsg, setProfileMsg] = useState(null);
  const [profileErr, setProfileErr] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState(null);
  const [pwErr, setPwErr] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [history, setHistory] = useState([]);
  const [theme, setTheme] = useState(user?.theme || "light");

  // Admin AI & Automation state
  const [aiCfg, setAiCfg] = useState({
    provider: "gemini",
    model: "gemini-2.5-flash",
    dailyUserLimit: 50,
    enabled: true,
  });
  const [aiCfgMsg, setAiCfgMsg] = useState(null);
  const [rules, setRules] = useState([]);
  const [autoLogs, setAutoLogs] = useState([]);
  const [newRule, setNewRule] = useState({
    name: "",
    trigger: "deadline_approaching",
    action: "send_notification",
  });

  useEffect(() => {
    setName(user?.name || "");
    setJobTitle(user?.jobTitle || "");
    setDepartment(user?.department || "");
    setPhone(user?.phone || "");
  }, [user]);

  const loadSecurity = async () => {
    try {
      const [sRes, hRes] = await Promise.all([getSessions(), getLoginHistory(10)]);
      setSessions(sRes.sessions || []);
      setHistory(hRes.history || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSecurity();
    if (isAdmin) {
      getAiConfig()
        .then((res) => res.config && setAiCfg(res.config))
        .catch(() => {});
      getAutomationRules()
        .then((res) => setRules(res.rules || []))
        .catch(() => {});
      getAutomationLogs()
        .then((res) => setAutoLogs(res.logs || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleSaveTheme = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      await updateProfile({ theme: nextTheme });
      await refreshUser();
    } catch {
      // ignore
    }
  };

  const handleSaveAiConfig = async (e) => {
    e.preventDefault();
    setAiCfgMsg(null);
    try {
      await updateAiConfig(aiCfg);
      setAiCfgMsg("AI provider configuration saved.");
    } catch (err) {
      setAiCfgMsg(err.response?.data?.message || "Failed to save AI config.");
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!newRule.name.trim()) return;
    try {
      await createAutomationRule(newRule);
      setNewRule({ name: "", trigger: "deadline_approaching", action: "send_notification" });
      const res = await getAutomationRules();
      setRules(res.rules || []);
    } catch {
      // ignore
    }
  };

  const handleRunAutomations = async () => {
    try {
      await runAutomationsNow();
      const [rRes, lRes] = await Promise.all([getAutomationRules(), getAutomationLogs()]);
      setRules(rRes.rules || []);
      setAutoLogs(lRes.logs || []);
    } catch {
      // ignore
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    try {
      setSavingProfile(true);
      await updateProfile({ name, jobTitle, department, phone });
      await refreshUser();
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileErr(null);
    setProfileMsg(null);
    try {
      await uploadAvatar(file);
      await refreshUser();
      setProfileMsg("Profile picture updated.");
    } catch (err) {
      setProfileErr(err.response?.data?.message || "Failed to upload avatar.");
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    try {
      setSavingPw(true);
      await changePassword({ currentPassword, newPassword });
      setPwMsg("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPwErr(err.response?.data?.message || "Failed to change password.");
    } finally {
      setSavingPw(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id);
      loadSecurity();
    } catch {
      // ignore
    }
  };

  return (
    <section className="space-y-6">
      {/* PROFILE SETTINGS */}
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-[#222222] mb-1">Profile Settings</h2>
        <p className="text-sm text-gray-500 mb-6">
          Update your personal details and workspace profile picture.
        </p>

        {profileMsg && (
          <div className="mb-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
            {profileMsg}
          </div>
        )}
        {profileErr && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {profileErr}
          </div>
        )}

        <div className="mb-6 flex items-center gap-4">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              className="w-16 h-16 rounded-full object-cover border border-[#F5E7C6]"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-white text-xl font-bold">
              {(user?.name || "U")[0].toUpperCase()}
            </div>
          )}
          <div>
            <label className="cursor-pointer inline-block px-4 py-2 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] text-sm font-semibold text-[#222222]">
              Change Avatar
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Job Title</label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Department</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-xl bg-[#FA8112] text-white font-semibold text-sm hover:opacity-90 disabled:opacity-60"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      {/* CHANGE PASSWORD */}
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-[#222222] mb-1">Change Password</h2>
        <p className="text-sm text-gray-500 mb-5">
          Update your password regularly to keep your account secure.
        </p>

        {pwMsg && (
          <div className="mb-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {pwErr}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingPw}
              className="px-6 py-2.5 rounded-xl bg-[#222222] text-white font-semibold text-sm hover:opacity-90 disabled:opacity-60"
            >
              {savingPw ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>

      {/* ACTIVE SESSIONS & LOGIN HISTORY */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
          <h3 className="text-lg font-bold text-[#222222] mb-4">Active Sessions</h3>
          <div className="space-y-3">
            {sessions.length === 0 ? (
              <p className="text-sm text-gray-500">No active sessions.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s._id}
                  className="p-3 rounded-xl bg-[#FAF3E1]/50 border border-[#F5E7C6] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#222222]">
                      {s.deviceName} {s.isCurrent && "(Current)"}
                    </p>
                    <p className="text-xs text-gray-500">
                      IP: {s.ipAddress} • Last used:{" "}
                      {new Date(s.lastUsedAt).toLocaleString()}
                    </p>
                  </div>
                  {!s.isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s._id)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
          <h3 className="text-lg font-bold text-[#222222] mb-4">Recent Login History</h3>
          <div className="space-y-3">
            {history.length === 0 ? (
              <p className="text-sm text-gray-500">No login history.</p>
            ) : (
              history.map((h) => (
                <div
                  key={h._id}
                  className="p-3 rounded-xl bg-[#FAF3E1]/50 border border-[#F5E7C6] text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#222222]">{h.deviceName}</span>
                    <span className="text-xs font-bold capitalize text-green-700">
                      {h.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    In: {new Date(h.createdAt).toLocaleString()}
                    {h.logoutAt && ` • Out: ${new Date(h.logoutAt).toLocaleString()}`}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      {/* APPEARANCE */}
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#222222]">Workspace Appearance</h3>
          <p className="text-xs text-gray-500">Choose your preferred interface theme.</p>
        </div>
        <div className="flex gap-2">
          {["light", "dark", "system"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleSaveTheme(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition ${
                theme === t
                  ? "bg-[#FA8112] text-white"
                  : "bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ADMIN: AI PROVIDER & AUTOMATION ENGINE */}
      {isAdmin && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-[#222222]">
              Admin: AI Provider & Limits
            </h3>
            {aiCfgMsg && (
              <p className="text-xs font-semibold text-[#FA8112]">{aiCfgMsg}</p>
            )}
            <form onSubmit={handleSaveAiConfig} className="grid sm:grid-cols-4 gap-3">
              <select
                value={aiCfg.provider}
                onChange={(e) => setAiCfg({ ...aiCfg, provider: e.target.value })}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="custom">Custom OpenAI-Compatible</option>
              </select>
              <input
                type="text"
                value={aiCfg.model}
                onChange={(e) => setAiCfg({ ...aiCfg, model: e.target.value })}
                placeholder="Model name"
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={aiCfg.dailyUserLimit}
                onChange={(e) =>
                  setAiCfg({ ...aiCfg, dailyUserLimit: Number(e.target.value) })
                }
                placeholder="Daily user limit"
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#FA8112] text-white text-sm font-semibold py-2 px-4"
              >
                Save AI Config
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#222222]">
                Admin: Automation Rules ({rules.length})
              </h3>
              <button
                type="button"
                onClick={handleRunAutomations}
                className="px-4 py-2 rounded-xl bg-[#222222] text-white text-xs font-semibold"
              >
                ▶ Run Automations Now
              </button>
            </div>
            <form onSubmit={handleCreateRule} className="grid sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Rule Name *"
                value={newRule.name}
                onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
              <select
                value={newRule.trigger}
                onChange={(e) => setNewRule({ ...newRule, trigger: e.target.value })}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="deadline_approaching">Deadline Approaching</option>
                <option value="task_overdue">Task Overdue</option>
                <option value="project_completed">All Project Tasks Completed</option>
              </select>
              <select
                value={newRule.action}
                onChange={(e) => setNewRule({ ...newRule, action: e.target.value })}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="send_notification">Send Notification</option>
                <option value="update_project_status">Update Project Status</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#FA8112] text-white text-sm font-semibold py-2 px-4"
              >
                + Add Rule
              </button>
            </form>
            <div className="space-y-2">
              {rules.map((r) => (
                <div
                  key={r._id}
                  className="p-3 rounded-xl bg-[#FAF3E1]/50 border border-[#F5E7C6] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#222222]">{r.name}</span>
                    <span className="ml-2 text-gray-500">
                      ({r.trigger} → {r.action}) • Runs: {r.executionCount}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleAutomationRule(r._id, !r.enabled).then(() =>
                          getAutomationRules().then((res) => setRules(res.rules || []))
                        )
                      }
                      className={`px-2.5 py-1 rounded-full font-bold ${
                        r.enabled
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {r.enabled ? "Enabled" : "Disabled"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        deleteAutomationRule(r._id).then(() =>
                          getAutomationRules().then((res) => setRules(res.rules || []))
                        )
                      }
                      className="text-red-600 font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {autoLogs.length > 0 && (
                <p className="text-xs text-gray-500 pt-2">
                  Latest execution: {autoLogs[0].ruleName} — {autoLogs[0].summary}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SettingsView;
