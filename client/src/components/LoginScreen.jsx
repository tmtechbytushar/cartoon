import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Users, Volume2, Download, ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';
import { fetchAuthConfig, loginWithGoogle, setupGoogleClientId } from '../api';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleIdentityScript() {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.google?.accounts) {
      resolve(window.google);
      return;
    }
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')));
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Could not connect to accounts.google.com'));
    document.head.appendChild(script);
  });
}

export default function LoginScreen({ onLoginSuccess }) {
  const [authConfig, setAuthConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Local first-time Client ID setup helper (only active on localhost when unconfigured)
  const [clientIdInput, setClientIdInput] = useState('');
  const [savingClientId, setSavingClientId] = useState(false);

  const googleBtnContainerRef = useRef(null);
  const tokenClientRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const cfg = await fetchAuthConfig();
        if (active) setAuthConfig(cfg);
      } catch (err) {
        if (active) setErrorMsg('সার্ভারের সাথে কানেক্ট করা যাচ্ছে না। Server চালু আছে কিনা চেক করুন।');
      } finally {
        if (active) setLoadingConfig(false);
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const clientId = authConfig?.googleClientId;
    if (!clientId) return;

    let cancelled = false;
    loadGoogleIdentityScript()
      .then((googleObj) => {
        if (cancelled || !googleObj?.accounts) return;

        // 1. Initialize Google ID Token / Official Button
        googleObj.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) return;
            setSigningIn(true);
            setErrorMsg('');
            try {
              const res = await loginWithGoogle({ credential: response.credential });
              onLoginSuccess(res.user);
            } catch (err) {
              setErrorMsg(err.message || 'Google লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
              setSigningIn(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        if (googleBtnContainerRef.current) {
          googleBtnContainerRef.current.innerHTML = '';
          const btnWidth = Math.min(340, Math.max(250, googleBtnContainerRef.current.clientWidth || 320));
          googleObj.accounts.id.renderButton(googleBtnContainerRef.current, {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            width: btnWidth,
          });
        }

        // 2. Initialize OAuth2 Popup Token Client (Works reliably on iOS Safari & Mobile Browsers)
        if (googleObj.accounts.oauth2) {
          tokenClientRef.current = googleObj.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            callback: async (tokenResp) => {
              if (tokenResp?.error) {
                setSigningIn(false);
                if (tokenResp.error !== 'popup_closed_by_user') {
                  setErrorMsg(tokenResp.error_description || 'Google সাইন-ইন বাতিল হয়েছে।');
                }
                return;
              }
              if (!tokenResp?.access_token) {
                setSigningIn(false);
                return;
              }
              setSigningIn(true);
              setErrorMsg('');
              try {
                const res = await loginWithGoogle({ accessToken: tokenResp.access_token });
                onLoginSuccess(res.user);
              } catch (err) {
                setErrorMsg(err.message || 'Google ভেরিফিকেশন ব্যর্থ হয়েছে।');
                setSigningIn(false);
              }
            },
          });
        }

        setGsiReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err.message || 'Google Sign-In স্ক্রিপ্ট লোড করা যায়নি। ইন্টারনেট চেক করুন।');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authConfig?.googleClientId, onLoginSuccess]);

  const handlePopupContinueWithGoogle = () => {
    setErrorMsg('');
    if (!authConfig?.googleClientId) {
      setErrorMsg('প্রথমে সার্ভারের GOOGLE_CLIENT_ID কনফিগার করুন।');
      return;
    }
    if (!tokenClientRef.current) {
      setErrorMsg('Google Sign-In এখনো প্রস্তুত হচ্ছে, ১ সেকেন্ড পর আবার ক্লিক করুন।');
      return;
    }
    setSigningIn(true);
    try {
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setSigningIn(false);
      setErrorMsg(err.message || 'Google পপআপ খোলা যায়নি।');
    }
  };

  const handleSaveLocalClientId = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!clientIdInput.trim()) {
      setErrorMsg('আপনার Google OAuth Client ID পেস্ট করুন।');
      return;
    }
    setSavingClientId(true);
    try {
      const saved = await setupGoogleClientId({ googleClientId: clientIdInput.trim() });
      setAuthConfig((prev) => ({
        ...prev,
        configured: true,
        googleClientId: saved.googleClientId,
        canConfigureFromUi: false,
      }));
      setClientIdInput('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingClientId(false);
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://cartoon.mehmedit.com';

  return (
    <div className="auth-gate-screen">
      <div className="auth-glow auth-glow-1" />
      <div className="auth-glow auth-glow-2" />

      <div className="auth-card">
        <div className="auth-brand-badge">
          <div className="brand-logo auth-logo-lg">2D</div>
          <span className="auth-domain-pill">cartoon.mehmedit.com</span>
        </div>

        <h1 className="auth-title">ToonGram 2D Animation Studio</h1>
        <p className="auth-subtitle">
          সহজেই তৈরি করুন ২ডি কার্টুন অ্যানিমেশন, নিজের কাস্টম ক্যারেক্টার ইমপোর্ট ও অটো লিপ-সিঙ্ক ভিডিও
        </p>

        <div className="auth-feature-chips">
          <span><Sparkles size={13} /> ২৮টি ২ডি সিন</span>
          <span><Users size={13} /> ২০+ ও কাস্টম ক্যারেক্টার</span>
          <span><Volume2 size={13} /> ২২টি মুভমেন্ট ও নিখুঁত লিপ-সিঙ্ক</span>
          <span><Download size={13} /> HD ভিডিও এক্সপোর্ট</span>
        </div>

        <div className="auth-action-zone">
          {loadingConfig ? (
            <div className="auth-loading-row">
              <div className="spinner spinner-sm" />
              <span>Checking Google Sign-In...</span>
            </div>
          ) : authConfig?.googleClientId ? (
            <>
              {/* Custom Full-Width Continue with Google Button (Mobile + Desktop Popup Safe) */}
              <button
                type="button"
                className="google-continue-btn"
                onClick={handlePopupContinueWithGoogle}
                disabled={signingIn || !gsiReady}
              >
                <svg className="google-g-icon" viewBox="0 0 24 24" width="20" height="20">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.74-.06-1.47-.19-2.18H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.06z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>{signingIn ? 'Signing in with Google...' : 'Continue with Google'}</span>
              </button>

              {/* Official Google Identity Button Fallback */}
              <div className="gis-official-wrap" ref={googleBtnContainerRef} />
            </>
          ) : (
            <div className="auth-setup-box">
              <div className="auth-setup-head">
                <KeyRound size={16} className="accent-icon" />
                <strong>Google OAuth Client ID সেটআপ প্রয়োজন</strong>
              </div>
              <p>
                Google Cloud Console থেকে একটি <strong>Web OAuth Client ID</strong> তৈরি করে{' '}
                <em>Authorized JavaScript origins</em>-এ নিচের লিঙ্ক দুটি দিন:
              </p>
              <div className="origin-code-list">
                <code>https://cartoon.mehmedit.com</code>
                {currentOrigin !== 'https://cartoon.mehmedit.com' && <code>{currentOrigin}</code>}
              </div>

              {authConfig?.canConfigureFromUi ? (
                <form className="client-id-setup-form" onSubmit={handleSaveLocalClientId}>
                  <input
                    type="text"
                    className="studio-input"
                    placeholder="Paste xxxxx.apps.googleusercontent.com"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                  />
                  <button type="submit" className="btn-primary btn-full" disabled={savingClientId}>
                    {savingClientId ? 'Saving...' : 'Save Client ID & Enable Google Login'}
                  </button>
                </form>
              ) : (
                <p className="setup-env-hint">
                  সার্ভারের <code>.env</code> ফাইলে <code>GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com</code> বসিয়ে সার্ভার রিস্টার্ট করুন।
                </p>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="auth-error-box">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="auth-footer-note">
          <ShieldCheck size={14} className="accent-icon" />
          <span>আপনার সব প্রজেক্ট ও ইমপোর্ট করা ক্যারেক্টার আপনার Google অ্যাকাউন্টে সুরক্ষিত থাকবে</span>
        </div>
      </div>
    </div>
  );
}
