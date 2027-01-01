import React, { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  CloudUpload,
  X,
  ShieldCheck,
  Users,
  Bell,
  Flame,
  Settings,
  RefreshCw,
  Ban,
  CheckCircle2,
  Trash2,
  Send,
  Crown,
  HardDrive,
  Search,
  Upload,
  Volume2,
  Megaphone,
  Smartphone,
} from 'lucide-react';
import {
  fetchAdminOverview,
  adminUpdateUser,
  adminDeleteUser,
  adminUpdateSiteSettings,
  adminSaveFirebaseConfig,
  adminSaveAdsense,
  adminSaveAiVoiceKey,
  adminRemoveAiVoiceKey,
  adminSendNotification,
  adminDeleteNotification,
} from '../api';
import { AdsenseGuide, AzureGuide } from './VoiceKeyGuide';
import SeoPanel from './SeoPanel';
import PopupsPanel from './PopupsPanel';
import AndroidAppPanel from './AndroidAppPanel';
import DriveBackupPanel from './DriveBackupPanel';

function parseFirebaseSnippet(raw) {
  const out = {};
  const keys = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
    'databaseURL',
  ];
  keys.forEach((k) => {
    const re = new RegExp(`${k}\\s*:\\s*["']([^"']+)["']`);
    const m = raw.match(re);
    if (m && m[1]) out[k] = m[1].trim();
  });
  return out;
}

const USERS_PER_PAGE = 25;

/** Google's permission page sends the admin back with the outcome in the address. */
const driveAnswer = () => new URLSearchParams(window.location.search).get('drive');

export default function AdminPanelModal({ isOpen, onClose, currentUser, onShowToast }) {
  const [tab, setTab] = useState(() => (driveAnswer() ? 'drive' : 'users')); // 'users' | 'notifications' | 'firebase' | 'settings'
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Users Filter State
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'app' | 'web' | 'active' | 'vip' | 'blocked'
  const [busyUserId, setBusyUserId] = useState('');
  const [usersShown, setUsersShown] = useState(USERS_PER_PAGE);

  // Send Notification Form State
  const [notifTarget, setNotifTarget] = useState('all'); // 'all' | 'user'
  const [notifTargetUserId, setNotifTargetUserId] = useState('');
  const [notifType, setNotifType] = useState('info');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifLink, setNotifLink] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);
  const [lastPushReport, setLastPushReport] = useState(null);

  // Firebase Config Form State
  const [snippetInput, setSnippetInput] = useState('');
  const [webCfg, setWebCfg] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    databaseURL: '',
  });
  const [vapidKey, setVapidKey] = useState('');
  const [serviceAccountText, setServiceAccountText] = useState('');
  const [googleServicesText, setGoogleServicesText] = useState('');
  const [savingFirebase, setSavingFirebase] = useState(false);

  // AI Voice (Azure) Key Form State
  const [azureKey, setAzureKey] = useState('');
  const [azureRegion, setAzureRegion] = useState('centralindia');
  const [savingAzure, setSavingAzure] = useState(false);

  // AdSense Form State
  const [ads, setAds] = useState({ enabled: false, publisherId: '', pageSlot: '', studioSlot: '', hideForVip: true, contactEmail: '' });
  const [savingAds, setSavingAds] = useState(false);

  // Site Settings State
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [announcementBanner, setAnnouncementBanner] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchAdminOverview();
      setOverview(data);

      setMaintenanceMode(Boolean(data.siteSettings?.maintenanceMode));
      setMaintenanceMessage(data.siteSettings?.maintenanceMessage || '');
      setAnnouncementBanner(data.siteSettings?.announcementBanner || '');

      if (data.adsense) setAds(data.adsense);

      if (data.aiVoiceStatus?.region) setAzureRegion(data.aiVoiceStatus.region);

      if (data.firebaseStatus?.webConfig) {
        setWebCfg((prev) => ({
          ...prev,
          ...data.firebaseStatus.webConfig,
        }));
      }
      setVapidKey(data.firebaseStatus?.vapidKey || '');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDashboard();
    }
  }, [isOpen]);

  useEffect(() => {
    const answer = driveAnswer();
    if (!answer) return;
    window.history.replaceState(null, '', window.location.pathname);
    if (answer === 'ok') onShowToast?.('Google Drive যুক্ত হয়েছে। এবার "এখনই ব্যাকআপ নিন" চাপুন।');
    else onShowToast?.(answer.slice(0, 200), 'error');
  }, []);

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    const q = userSearch.trim().toLowerCase();
    return list.filter((u) => {
      if (userFilter === 'blocked' && u.status !== 'blocked') return false;
      if (userFilter === 'active' && u.status === 'blocked') return false;
      if (userFilter === 'vip' && u.plan !== 'vip') return false;
      if (userFilter === 'app' && !u.seen?.app) return false;
      if (userFilter === 'web' && !u.seen?.web) return false;
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.users, userSearch, userFilter]);

  // Every search or filter starts from the top again
  useEffect(() => {
    setUsersShown(USERS_PER_PAGE);
  }, [isOpen, userSearch, userFilter]);

  if (!isOpen) return null;

  const handleUserPatch = async (u, patch, successMsg) => {
    setBusyUserId(u.id);
    try {
      const res = await adminUpdateUser(u.id, patch);
      setOverview((prev) => ({
        ...prev,
        users: (prev?.users || []).map((x) => (x.id === u.id ? { ...x, ...res.user } : x)),
      }));
      if (successMsg && onShowToast) onShowToast(successMsg);
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setBusyUserId('');
    }
  };

  const handleToggleBlockUser = async (u) => {
    if (u.status !== 'blocked') {
      const reason = window.prompt(
        `Block "${u.email}"? (ইচ্ছা করলে কারণ লিখুন):`,
        'অ্যাডমিন আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করেছেন।'
      );
      if (reason === null) return;
      await handleUserPatch(
        u,
        { status: 'blocked', blockReason: reason },
        `${u.name} ব্লক করা হয়েছে`
      );
    } else {
      await handleUserPatch(
        u,
        { status: 'active', blockReason: '' },
        `${u.name} আনব্লক করা হয়েছে`
      );
    }
  };

  const handleRemoveUser = async (u) => {
    if (!window.confirm(`"${u.name} (${u.email})"-কে স্থায়ীভাবে ডিলিট করতে চান?`)) return;
    setBusyUserId(u.id);
    try {
      await adminDeleteUser(u.id);
      setOverview((prev) => ({
        ...prev,
        users: (prev?.users || []).filter((x) => x.id !== u.id),
      }));
      if (onShowToast) onShowToast(`Deleted user ${u.email}`);
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setBusyUserId('');
    }
  };

  const handleSendNotificationSubmit = async (e) => {
    e.preventDefault();
    setLastPushReport(null);
    setSendingNotif(true);
    try {
      const res = await adminSendNotification({
        title: notifTitle,
        body: notifBody,
        link: notifLink,
        type: notifType,
        target: notifTarget,
        targetUserId: notifTarget === 'user' ? notifTargetUserId : '',
      });
      setNotifTitle('');
      setNotifBody('');
      setLastPushReport(res.pushResult);
      setOverview((prev) => ({
        ...prev,
        notifications: [res.notification, ...(prev?.notifications || [])],
      }));
      if (onShowToast) {
        onShowToast('নোটিফিকেশন সফলভাবে পাঠানো হয়েছে!');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleDeleteNotif = async (id) => {
    try {
      await adminDeleteNotification(id);
      setOverview((prev) => ({
        ...prev,
        notifications: (prev?.notifications || []).filter((n) => n.id !== id),
      }));
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleAutoParseSnippet = (val) => {
    setSnippetInput(val);
    const extracted = parseFirebaseSnippet(val);
    if (Object.keys(extracted).length > 0) {
      setWebCfg((prev) => ({ ...prev, ...extracted }));
    }
  };

  const handleServiceAccountFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const txt = await file.text();
    setServiceAccountText(txt);
  };

  const handleSaveAds = async (e) => {
    e.preventDefault();
    setSavingAds(true);
    try {
      setAds(await adminSaveAdsense(ads));
      if (onShowToast) onShowToast('বিজ্ঞাপনের সেটিংস সেভ হয়েছে');
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSavingAds(false);
    }
  };

  const handleSaveAzure = async (e) => {
    e.preventDefault();
    setSavingAzure(true);
    try {
      const res = await adminSaveAiVoiceKey({ key: azureKey, region: azureRegion });
      setAzureKey('');
      if (onShowToast) onShowToast(res.message);
      await loadDashboard();
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSavingAzure(false);
    }
  };

  const handleRemoveAzure = async () => {
    if (!window.confirm('AI ভয়েসের key মুছে ফেলবেন? নতুন ভয়েস বানানো বন্ধ হয়ে যাবে।')) return;
    try {
      await adminRemoveAiVoiceKey();
      if (onShowToast) onShowToast('Key মুছে ফেলা হয়েছে');
      await loadDashboard();
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleSaveFirebase = async (e) => {
    e.preventDefault();
    setSavingFirebase(true);
    try {
      const res = await adminSaveFirebaseConfig({
        webConfig: webCfg,
        vapidKey,
        serviceAccountJson: serviceAccountText.trim() || null,
        googleServicesJson: googleServicesText.trim() || null,
      });
      setServiceAccountText('');
      setGoogleServicesText('');
      await loadDashboard();
      if (onShowToast) onShowToast(res.message || 'Firebase config saved!');
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSavingFirebase(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminUpdateSiteSettings({
        maintenanceMode,
        maintenanceMessage,
        announcementBanner,
      });
      if (onShowToast) onShowToast('সাইট সেটিংস আপডেট হয়েছে!');
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const stats = overview?.stats || {};

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card admin-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Top Admin Header */}
        <div className="modal-header admin-modal-header">
          <div className="modal-title-row">
            <div className="admin-shield-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3>ToonGram Super Admin Panel</h3>
              <p>Logged in as {currentUser?.email} • Full User & Firebase Notification Control</p>
            </div>
          </div>

          <div className="admin-hdr-actions">
            <button
              type="button"
              className="btn-secondary btn-xs"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button type="button" className="btn-primary btn-xs" onClick={onClose}>
              Open 2D Studio →
            </button>
            <button type="button" className="icon-btn" onClick={onClose}>
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="admin-kpi-strip">
          <div className="admin-kpi-box">
            <span>Total Users</span>
            <strong>{stats.totalUsers ?? 0}</strong>
            <small>{stats.active24h ?? 0} active today</small>
          </div>
          <div className="admin-kpi-box">
            <span>📱 App Users</span>
            <strong>{stats.visitors?.app ?? 0}</strong>
            <small>{stats.visitors?.appToday ?? 0} active today</small>
          </div>
          <div className="admin-kpi-box">
            <span>🌐 Web Users</span>
            <strong>{stats.visitors?.web ?? 0}</strong>
            <small>
              {stats.visitors?.webToday ?? 0} active today • {stats.visitors?.both ?? 0} use both
            </small>
          </div>
          <div className="admin-kpi-box">
            <span>FCM Push Devices</span>
            <strong>{stats.fcmSubscribers ?? 0}</strong>
            <small>{overview?.firebaseStatus?.fcmServerConfigured ? 'Firebase FCM Ready' : 'In-App Active'}</small>
          </div>
          <div className="admin-kpi-box">
            <span>Blocked Users</span>
            <strong>{stats.blockedCount ?? 0}</strong>
            <small>Access Controlled</small>
          </div>
          <div className="admin-kpi-box emerald">
            <span>Hostinger Load</span>
            <strong>{stats.serverMemoryMB ?? 0} MB RAM</strong>
            <small>⚡ Phone/Browser Cache Active</small>
          </div>
        </div>

        {/* 4 Navigation Tabs */}
        <div className="modal-tabs admin-tabs">
          <button
            type="button"
            className={`tab-pill ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            <Users size={14} /> Users Control ({overview?.users?.length || 0})
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'notifications' ? 'active' : ''}`}
            onClick={() => setTab('notifications')}
          >
            <Bell size={14} /> Send Notification
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'firebase' ? 'active' : ''}`}
            onClick={() => setTab('firebase')}
          >
            <Flame size={14} /> Firebase Setup
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'app' ? 'active' : ''}`}
            onClick={() => setTab('app')}
          >
            <Smartphone size={14} /> Android অ্যাপ
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'popups' ? 'active' : ''}`}
            onClick={() => setTab('popups')}
          >
            <AppWindow size={14} /> পপআপ
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'voice' ? 'active' : ''}`}
            onClick={() => setTab('voice')}
          >
            <Volume2 size={14} /> AI ভয়েস
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'ads' ? 'active' : ''}`}
            onClick={() => setTab('ads')}
          >
            <Megaphone size={14} /> বিজ্ঞাপন
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'seo' ? 'active' : ''}`}
            onClick={() => setTab('seo')}
          >
            <Search size={14} /> SEO
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Settings size={14} /> Site & Cache
          </button>
          {currentUser?.isSuperAdmin && (
            <button type="button" className={`tab-pill ${tab === 'drive' ? 'active' : ''}`} onClick={() => setTab('drive')}>
              <CloudUpload size={14} /> Drive ব্যাকআপ
            </button>
          )}
        </div>

        <div className="modal-body admin-modal-body">
          {errorMsg && <div className="or-error-banner" style={{ marginBottom: 12 }}>{errorMsg}</div>}

          {/* ==================== TAB 1: USERS CONTROL ==================== */}
          {tab === 'users' && (
            <div className="admin-section">
              <div className="admin-users-toolbar">
                <div className="admin-search-wrap">
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder="Search user by name or Gmail..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
                <div className="filter-pills">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'app', label: '📱 App' },
                    { id: 'web', label: '🌐 Web' },
                    { id: 'active', label: 'Active' },
                    { id: 'vip', label: 'VIP' },
                    { id: 'blocked', label: 'Blocked' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={userFilter === f.id ? 'active' : ''}
                      onClick={() => setUserFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-user-list">
                {filteredUsers.length === 0 && (
                  <div className="dropdown-empty">No matching users found</div>
                )}

                {filteredUsers.slice(0, usersShown).map((u) => {
                  const isBusy = busyUserId === u.id;
                  return (
                    <div
                      key={u.id}
                      className={`admin-user-card ${u.status === 'blocked' ? 'is-blocked' : ''}`}
                    >
                      <div className="admin-user-main">
                        {u.picture ? (
                          <img
                            src={u.picture}
                            alt={u.name}
                            className="admin-user-avatar"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="admin-user-avatar fallback">
                            {(u.name || 'U').slice(0, 1).toUpperCase()}
                          </div>
                        )}

                        <div className="admin-user-info">
                          <div className="admin-user-name-row">
                            <strong>{u.name}</strong>
                            {u.isSuperAdmin && <span className="admin-tag super">Super Admin</span>}
                            {!u.isSuperAdmin && u.isAdmin && <span className="admin-tag">Admin</span>}
                            {u.plan === 'vip' && <span className="admin-tag vip">⭐ VIP</span>}
                            {u.status === 'blocked' && <span className="admin-tag blocked">Blocked</span>}
                            {u.fcmConnected && <span className="admin-tag push">🔔 Push On</span>}
                          </div>
                          <span className="admin-user-email">{u.email}</span>
                          <small className="admin-user-meta">
                            Last login:{' '}
                            {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                            {u.seen?.app && ` • 📱 App: ${new Date(u.seen.app).toLocaleString()}`}
                            {u.seen?.web && ` • 🌐 Web: ${new Date(u.seen.web).toLocaleString()}`}
                          </small>
                        </div>
                      </div>

                      {/* Feature Permissions & Action Controls */}
                      <div className="admin-user-controls">
                        <div className="admin-perm-checks">
                          <label title="Allow Video Export (.webm)">
                            <input
                              type="checkbox"
                              disabled={isBusy || u.isSuperAdmin}
                              checked={u.permissions?.canExport !== false}
                              onChange={(e) =>
                                handleUserPatch(
                                  u,
                                  {
                                    permissions: {
                                      ...u.permissions,
                                      canExport: e.target.checked,
                                    },
                                  },
                                  `Updated export permission for ${u.name}`
                                )
                              }
                            />
                            Export
                          </label>
                          <label title="Allow Custom Character Import">
                            <input
                              type="checkbox"
                              disabled={isBusy || u.isSuperAdmin}
                              checked={u.permissions?.canImportChar !== false}
                              onChange={(e) =>
                                handleUserPatch(
                                  u,
                                  {
                                    permissions: {
                                      ...u.permissions,
                                      canImportChar: e.target.checked,
                                    },
                                  },
                                  `Updated character import permission for ${u.name}`
                                )
                              }
                            />
                            Char Import
                          </label>
                          <label title="Allow Voice / AI Lip-Sync">
                            <input
                              type="checkbox"
                              disabled={isBusy || u.isSuperAdmin}
                              checked={u.permissions?.canAiVoice !== false}
                              onChange={(e) =>
                                handleUserPatch(
                                  u,
                                  {
                                    permissions: {
                                      ...u.permissions,
                                      canAiVoice: e.target.checked,
                                    },
                                  },
                                  `Updated voice permission for ${u.name}`
                                )
                              }
                            />
                            Voice
                          </label>
                        </div>

                        <div className="admin-action-btns">
                          <button
                            type="button"
                            className="btn-secondary btn-xs"
                            title="Send Personal Notification to this user"
                            onClick={() => {
                              setNotifTarget('user');
                              setNotifTargetUserId(u.id);
                              setTab('notifications');
                            }}
                          >
                            <Bell size={12} /> Notify
                          </button>

                          {!u.isSuperAdmin && (
                            <>
                              <button
                                type="button"
                                className="btn-secondary btn-xs"
                                disabled={isBusy}
                                onClick={() =>
                                  handleUserPatch(
                                    u,
                                    { plan: u.plan === 'vip' ? 'free' : 'vip' },
                                    `${u.name} set to ${u.plan === 'vip' ? 'Free' : 'VIP'}`
                                  )
                                }
                              >
                                <Crown size={12} /> {u.plan === 'vip' ? 'Make Free' : 'Make VIP'}
                              </button>

                              <button
                                type="button"
                                className={
                                  u.status === 'blocked'
                                    ? 'btn-primary btn-xs'
                                    : 'btn-danger btn-xs'
                                }
                                disabled={isBusy}
                                onClick={() => handleToggleBlockUser(u)}
                              >
                                <Ban size={12} /> {u.status === 'blocked' ? 'Unblock' : 'Block'}
                              </button>

                              <button
                                type="button"
                                className="icon-danger-sm"
                                title="Delete User"
                                disabled={isBusy}
                                onClick={() => handleRemoveUser(u)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filteredUsers.length > usersShown && (
                  <button type="button" className="btn-secondary btn-full" onClick={() => setUsersShown((n) => n + USERS_PER_PAGE)}>
                    আরও দেখুন ({usersShown} / {filteredUsers.length})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: SEND FIREBASE NOTIFICATION ==================== */}
          {tab === 'notifications' && (
            <div className="admin-section">
              <form className="admin-card-box" onSubmit={handleSendNotificationSubmit}>
                <h4><Send size={15} className="accent-icon" /> Send Push & In-App Notification</h4>
                <p className="helper-note" style={{ marginBottom: 10 }}>
                  Firebase FCM কনফিগার করা থাকলে ইউজারের ফোন/ব্রাউজারে ব্যাকগ্রাউন্ড Push Notification যাবে এবং সাইটের ভেতরেও সাথে সাথে Bell Popup দেখাবে।
                </p>

                <div className="field-row-2col" style={{ marginBottom: 8 }}>
                  <div>
                    <label className="field-label">Target Audience</label>
                    <select
                      className="studio-select"
                      value={notifTarget}
                      onChange={(e) => setNotifTarget(e.target.value)}
                    >
                      <option value="all">🌍 All Users (Broadcast)</option>
                      <option value="user">👤 Specific Single User</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Notification Style</label>
                    <select
                      className="studio-select"
                      value={notifType}
                      onChange={(e) => setNotifType(e.target.value)}
                    >
                      <option value="info">ℹ️ General Info</option>
                      <option value="success">✨ New Feature / Update</option>
                      <option value="promo">🎁 Special Offer / VIP</option>
                      <option value="warning">⚠️ Important Alert</option>
                    </select>
                  </div>
                </div>

                {notifTarget === 'user' && (
                  <div style={{ marginBottom: 8 }}>
                    <label className="field-label">Select User</label>
                    <select
                      className="studio-select"
                      value={notifTargetUserId}
                      onChange={(e) => setNotifTargetUserId(e.target.value)}
                      required
                    >
                      <option value="">-- Choose a user --</option>
                      {(overview?.users || []).map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <label className="field-label">Notification Title *</label>
                <input
                  type="text"
                  className="studio-input"
                  style={{ marginBottom: 8 }}
                  placeholder="যেমন: নতুন ২৮টি সিন ও অটো লিপ-সিঙ্ক আপডেট এসেছে!"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  required
                />

                <label className="field-label">Message Body *</label>
                <textarea
                  rows={3}
                  className="studio-textarea"
                  placeholder="আপনার মেসেজ লিখুন..."
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                  required
                />

                <label className="field-label">Optional Click URL</label>
                <input
                  type="text"
                  className="studio-input"
                  style={{ marginBottom: 10 }}
                  placeholder="https://cartoon.mehmedit.com"
                  value={notifLink}
                  onChange={(e) => setNotifLink(e.target.value)}
                />

                <button type="submit" className="btn-primary btn-full" disabled={sendingNotif}>
                  <Send size={14} />
                  {sendingNotif ? 'Sending via Firebase...' : 'Send Notification Now'}
                </button>

                {lastPushReport && (
                  <div className="or-connected-banner" style={{ marginTop: 10, padding: '8px 10px' }}>
                    <span className="or-ok">
                      <CheckCircle2 size={14} /> Delivered to Live Inbox! Firebase FCM Push:{' '}
                      {lastPushReport.fcmSent}/{lastPushReport.totalTokens} devices{lastPushReport.appSent ? ' • Android অ্যাপে গেছে' : ''}
                      {lastPushReport.rtdbSynced ? ' • Realtime DB Synced' : ''}
                    </span>
                  </div>
                )}
              </form>

              <div className="admin-card-box" style={{ marginTop: 12 }}>
                <h4>Recent Sent Notifications ({overview?.notifications?.length || 0})</h4>
                <div className="admin-notif-history">
                  {(overview?.notifications || []).length === 0 && (
                    <div className="dropdown-empty">এখনো কোনো নোটিফিকেশন পাঠানো হয়নি</div>
                  )}
                  {(overview?.notifications || []).map((n) => (
                    <div key={n.id} className="admin-notif-item">
                      <div>
                        <strong>{n.title}</strong>
                        <p>{n.body}</p>
                        <small>
                          To: {n.targetLabel || n.target} •{' '}
                          {new Date(n.createdAt).toLocaleString()}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="icon-danger-sm"
                        onClick={() => handleDeleteNotif(n.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: FIREBASE CONFIG SETUP ==================== */}
          {tab === 'firebase' && (
            <form className="admin-section" onSubmit={handleSaveFirebase}>
              <div className="admin-card-box">
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <h4><Flame size={16} className="accent-icon" /> Firebase Cloud Messaging (FCM) Setup</h4>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span
                      className={`admin-tag ${
                        overview?.firebaseStatus?.webConfigured ? 'push' : ''
                      }`}
                    >
                      {overview?.firebaseStatus?.webConfigured ? '✓ Web SDK Ready' : 'Web SDK Empty'}
                    </span>
                    <span
                      className={`admin-tag ${
                        overview?.firebaseStatus?.fcmServerConfigured ? 'vip' : ''
                      }`}
                    >
                      {overview?.firebaseStatus?.fcmServerConfigured
                        ? '✓ FCM Server Verified'
                        : 'FCM Key Optional'}
                    </span>
                  </div>
                </div>

                <label className="field-label">
                  Quick Auto-Fill: Firebase Console থেকে <code>firebaseConfig = {'{...}'}</code> পেস্ট করুন
                </label>
                <textarea
                  rows={3}
                  className="studio-textarea"
                  placeholder="Paste const firebaseConfig = { apiKey: '...', projectId: '...', ... } here to auto-fill!"
                  value={snippetInput}
                  onChange={(e) => handleAutoParseSnippet(e.target.value)}
                />

                <div className="field-row-2col" style={{ marginBottom: 7 }}>
                  <div>
                    <label className="field-label">apiKey</label>
                    <input
                      type="text"
                      className="studio-input"
                      value={webCfg.apiKey}
                      onChange={(e) => setWebCfg({ ...webCfg, apiKey: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">projectId</label>
                    <input
                      type="text"
                      className="studio-input"
                      value={webCfg.projectId}
                      onChange={(e) => setWebCfg({ ...webCfg, projectId: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field-row-2col" style={{ marginBottom: 7 }}>
                  <div>
                    <label className="field-label">messagingSenderId</label>
                    <input
                      type="text"
                      className="studio-input"
                      value={webCfg.messagingSenderId}
                      onChange={(e) =>
                        setWebCfg({ ...webCfg, messagingSenderId: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">appId</label>
                    <input
                      type="text"
                      className="studio-input"
                      value={webCfg.appId}
                      onChange={(e) => setWebCfg({ ...webCfg, appId: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field-row-2col" style={{ marginBottom: 7 }}>
                  <div>
                    <label className="field-label">authDomain</label>
                    <input
                      type="text"
                      className="studio-input"
                      placeholder="your-app.firebaseapp.com"
                      value={webCfg.authDomain}
                      onChange={(e) => setWebCfg({ ...webCfg, authDomain: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">databaseURL (Optional Realtime DB)</label>
                    <input
                      type="text"
                      className="studio-input"
                      placeholder="https://your-app-default-rtdb.firebaseio.com"
                      value={webCfg.databaseURL}
                      onChange={(e) => setWebCfg({ ...webCfg, databaseURL: e.target.value })}
                    />
                  </div>
                </div>

                <label className="field-label">
                  Web Push VAPID Key (Firebase → Project Settings → Cloud Messaging → Web Push certificates)
                </label>
                <input
                  type="text"
                  className="studio-input"
                  style={{ marginBottom: 10 }}
                  placeholder="BExxx... Web Push public key pair"
                  value={vapidKey}
                  onChange={(e) => setVapidKey(e.target.value)}
                />

                <div className="row-between" style={{ marginBottom: 4 }}>
                  <label className="field-label" style={{ marginBottom: 0 }}>
                    Firebase Service Account JSON (Project Settings → Service accounts → Generate new private key)
                  </label>
                  <label className="btn-secondary btn-xs" style={{ cursor: 'pointer' }}>
                    <Upload size={12} /> Upload .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      hidden
                      onChange={handleServiceAccountFile}
                    />
                  </label>
                </div>
                {overview?.firebaseStatus?.serviceAccountEmail && (
                  <small className="or-ok" style={{ display: 'block', marginBottom: 6 }}>
                    ✓ Active Service Account: {overview.firebaseStatus.serviceAccountEmail}
                  </small>
                )}
                <textarea
                  rows={3}
                  className="studio-textarea"
                  placeholder='{"type": "service_account", "project_id": "...", "private_key": "...", "client_email": "..."}'
                  value={serviceAccountText}
                  onChange={(e) => setServiceAccountText(e.target.value)}
                />

                <div className="row-between" style={{ marginBottom: 4, marginTop: 10 }}>
                  <label className="field-label" style={{ marginBottom: 0 }} htmlFor="google-services">
                    Android অ্যাপের google-services.json (Firebase → Add app → Android → com.mehmedit.toongram)
                  </label>
                  <label className="btn-secondary btn-xs" style={{ cursor: 'pointer' }}>
                    <Upload size={12} /> Upload .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      hidden
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) setGoogleServicesText(await file.text());
                      }}
                    />
                  </label>
                </div>
                {overview?.firebaseStatus?.androidAppId && (
                  <small className="or-ok" style={{ display: 'block', marginBottom: 6 }}>
                    ✓ Android অ্যাপ যুক্ত আছে
                  </small>
                )}
                <textarea
                  id="google-services"
                  rows={3}
                  className="studio-textarea"
                  style={{ marginBottom: 10 }}
                  placeholder='{"project_info": {...}, "client": [...]}'
                  value={googleServicesText}
                  onChange={(e) => setGoogleServicesText(e.target.value)}
                />

                <button type="submit" className="btn-primary btn-full" disabled={savingFirebase}>
                  {savingFirebase ? 'Verifying & Saving Firebase...' : 'Save & Connect Firebase'}
                </button>
              </div>
            </form>
          )}

          {tab === 'drive' && currentUser?.isSuperAdmin && <DriveBackupPanel onShowToast={onShowToast} onRestored={loadDashboard} />}

          {tab === 'app' && overview && (
            <AndroidAppPanel
              key={overview.androidApp?.code || 'none'}
              release={overview.androidApp}
              pushReady={Boolean(overview.firebaseStatus?.androidAppId && overview.firebaseStatus?.fcmServerConfigured)}
              onSaved={loadDashboard}
              onShowToast={onShowToast}
            />
          )}

          {/* ==================== TAB 4: SITE SETTINGS & CACHE OFFLOAD ==================== */}
          {tab === 'voice' && (
            <form className="admin-section" onSubmit={handleSaveAzure}>
              <div className="admin-card-box">
                <div className="row-between">
                  <h4><Volume2 size={16} className="accent-icon" /> AI ভয়েস (Azure Speech)</h4>
                  <span className={`admin-tag ${overview?.aiVoiceStatus?.enabled ? 'vip' : ''}`}>
                    {overview?.aiVoiceStatus?.enabled ? '✓ চালু আছে' : 'বন্ধ'}
                  </span>
                </div>

                <AzureGuide />
                <label className="field-label" htmlFor="azure-key">Azure Speech Key (KEY 1)</label>
                <input
                  id="azure-key"
                  type="password"
                  className="studio-input"
                  autoComplete="new-password"
                  placeholder={
                    overview?.aiVoiceStatus?.enabled
                      ? 'Key বসানো আছে। বদলাতে চাইলে নতুনটা পেস্ট করুন'
                      : 'Azure Portal → Speech service → Keys and Endpoint → KEY 1'
                  }
                  value={azureKey}
                  onChange={(e) => setAzureKey(e.target.value)}
                  required
                />

                <label className="field-label" htmlFor="azure-region">Region</label>
                <input
                  id="azure-region"
                  type="text"
                  className="studio-input"
                  placeholder="centralindia"
                  value={azureRegion}
                  onChange={(e) => setAzureRegion(e.target.value)}
                  required
                />

                <p className="helper-note">
                  এই মাসে ব্যবহার: {(overview?.aiVoiceStatus?.monthChars || 0).toLocaleString()} /{' '}
                  {(overview?.aiVoiceStatus?.monthlyChars || 0).toLocaleString()} অক্ষর। প্রতি ইউজার দিনে{' '}
                  {(overview?.aiVoiceStatus?.dailyChars || 0).toLocaleString()} অক্ষর।
                </p>

                <button type="submit" className="btn-primary btn-full" disabled={savingAzure}>
                  {savingAzure ? 'Key যাচাই হচ্ছে...' : 'যাচাই করে সেভ করুন'}
                </button>
                {overview?.aiVoiceStatus?.enabled && overview.aiVoiceStatus.source === 'admin' && (
                  <button
                    type="button"
                    className="btn-secondary btn-full"
                    style={{ marginTop: 8 }}
                    onClick={handleRemoveAzure}
                  >
                    <Trash2 size={14} /> Key মুছে ফেলুন
                  </button>
                )}
              </div>
            </form>
          )}

          {tab === 'ads' && (
            <form className="admin-section" onSubmit={handleSaveAds}>
              <div className="admin-card-box">
                <h4><Megaphone size={15} className="accent-icon" /> Google AdSense</h4>
                <AdsenseGuide />

                {[
                  ['publisherId', 'Publisher ID', 'ca-pub-1234567890123456', 'সাইটের মালিকানা যাচাই আর ads.txt এটা দিয়েই হয়।'],
                  ['pageSlot', 'খোলা পাতার Ad unit ID', '1234567890', 'গল্প আর নির্দেশিকার পাতায় দেখাবে। খালি রাখলে সেখানে বিজ্ঞাপন নেই।'],
                  ['studioSlot', 'স্টুডিওর Ad unit ID', '1234567890', 'স্টুডিওর বাঁ পাশের তালিকার একদম নিচে দেখাবে। খালি রাখলে স্টুডিওতে বিজ্ঞাপন নেই।'],
                  ['contactEmail', 'যোগাযোগের ইমেইল', 'name@example.com', 'এটা সবার জন্য খোলা "যোগাযোগ" পাতায় দেখা যাবে। খালি রাখলে পাতাটা থাকবে না।'],
                ].map(([key, label, placeholder, note]) => (
                  <div key={key} style={{ marginBottom: 12 }}>
                    <label className="field-label" htmlFor={`ads-${key}`}>{label}</label>
                    <input
                      id={`ads-${key}`}
                      type="text"
                      className="studio-input"
                      placeholder={placeholder}
                      autoComplete="off"
                      value={ads[key]}
                      onChange={(e) => setAds((a) => ({ ...a, [key]: e.target.value }))}
                    />
                    <p className="helper-note" style={{ fontSize: 12, marginTop: 4 }}>{note}</p>
                  </div>
                ))}

                {[
                  ['enabled', 'বিজ্ঞাপন দেখাও'],
                  ['hideForVip', 'স্টুডিওতে VIP ইউজার আর অ্যাডমিনকে বিজ্ঞাপন দেখাবে না'],
                ].map(([key, label]) => (
                  <label key={key} className="toggle-row" style={{ marginBottom: 8, fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={ads[key]}
                      onChange={(e) => setAds((a) => ({ ...a, [key]: e.target.checked }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}

                <button type="submit" className="btn-primary" disabled={savingAds || loading}>
                  {savingAds ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
                </button>
              </div>
            </form>
          )}

          {tab === 'popups' && overview?.popups && <PopupsPanel initial={overview.popups} onSaved={loadDashboard} onShowToast={onShowToast} />}

          {tab === 'seo' && overview?.seo && <SeoPanel initial={overview.seo} onShowToast={onShowToast} />}

          {tab === 'settings' && (
            <form className="admin-section" onSubmit={handleSaveSettings}>
              <div className="admin-card-box" style={{ marginBottom: 12 }}>
                <h4><HardDrive size={15} className="accent-icon" /> Hostinger Zero-Load Browser Cache Architecture</h4>
                <p className="helper-note" style={{ fontSize: 12, marginTop: 6 }}>
                  ✅ <strong>PWA Service Worker Cache:</strong> পুরো স্টুডিওর JS, CSS, ফন্ট এবং ২৮টি সিন ক্যাটালগ ইউজারের ব্রাউজার ও ফোনের ক্যাশ মেমোরি থেকে লোড হয় (<code>365 days immutable cache</code>)।<br />
                  ✅ <strong>Phone / Browser IndexedDB Storage:</strong> ইউজারের সব সেভ করা প্রজেক্ট, ইমপোর্ট করা কাস্টম ক্যারেক্টার PNG এবং ভয়েস অডিও সরাসরি ইউজারের ফোন বা ব্রাউজার স্টোরেজে সেভ হয়—ফলে আপনার Hostinger সার্ভারে ডিস্ক বা ব্যান্ডউইথের চাপ পড়ে না!
                </p>
              </div>

              <div className="admin-card-box">
                <h4>Global Site Controls</h4>

                <label className="field-label" style={{ marginTop: 8 }}>
                  Top Studio Announcement Banner (খালি রাখলে দেখাবে না)
                </label>
                <input
                  type="text"
                  className="studio-input"
                  style={{ marginBottom: 12 }}
                  placeholder="যেমন: 🎉 নতুন ২৮টি ২ডি সিন ও অটো লিপ-সিঙ্ক যুক্ত হয়েছে!"
                  value={announcementBanner}
                  onChange={(e) => setAnnouncementBanner(e.target.value)}
                />

                <label className="toggle-row" style={{ marginBottom: 8, fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                  />
                  <span>Enable Maintenance Mode (শুধু Admin প্রবেশ করতে পারবে, সাধারণ ইউজাররা বিরতি মেসেজ দেখবে)</span>
                </label>

                {maintenanceMode && (
                  <input
                    type="text"
                    className="studio-input"
                    style={{ marginBottom: 12 }}
                    placeholder="সাইটে আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন..."
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                  />
                )}

                <button type="submit" className="btn-primary" disabled={savingSettings}>
                  {savingSettings ? 'Saving...' : 'Save Site Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
