import React, { useEffect, useState } from 'react';
import { createWindowsCode, fetchCurrentUser } from '../api';
import LoginScreen from './LoginScreen';

/** What the Windows app asked for in the address, or null for an ordinary visit. */
export function windowsRequest(search = window.location.search) {
  const q = new URLSearchParams(search);
  const port = Number(q.get('windows'));
  const challenge = q.get('challenge') || '';
  const state = q.get('state') || '';
  const ok = Number.isInteger(port) && port >= 1024 && port <= 65535 && /^[\w-]{43}$/.test(challenge) && /^[\w-]{10,64}$/.test(state);
  return ok ? { port, challenge, state } : null;
}

/** Hands the login of this browser over to the Windows app on the same computer, only after a click. */
export default function WindowsLogin({ request }) {
  const [user, setUser] = useState(undefined);
  const [step, setStep] = useState('ask'); // 'ask' | 'busy' | 'done'
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCurrentUser().then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>একটু অপেক্ষা করুন...</p>
      </div>
    );
  }
  if (!user) return <LoginScreen onLoginSuccess={setUser} />;

  const denied = user.blocked || user.maintenance;
  const go = async () => {
    setStep('busy');
    setError('');
    try {
      const { code } = await createWindowsCode(request.challenge);
      window.location.href = `http://127.0.0.1:${request.port}/?${new URLSearchParams({ code, state: request.state })}`;
      setStep('done');
    } catch (err) {
      setError(err.message);
      setStep('ask');
    }
  };

  return (
    <div className="auth-gate-screen">
      <div className="auth-card">
        <h2 style={{ marginBottom: 10 }}>ToonGram Windows অ্যাপ</h2>
        {denied ? (
          <p className="auth-subtitle">{user.error}</p>
        ) : (
          <>
            <p className="auth-subtitle">
              এই কম্পিউটারের ToonGram অ্যাপে <strong>{user.email}</strong> দিয়ে লগইন হবে। আপনি নিজে অ্যাপ থেকে এই পাতা
              না খুলে থাকলে পাতাটি বন্ধ করে দিন।
            </p>
            <button type="button" className="btn-primary" onClick={go} disabled={step === 'busy'}>
              {step === 'ask' ? 'অ্যাপে লগইন করুন' : step === 'busy' ? 'একটু অপেক্ষা করুন…' : 'আবার চেষ্টা করুন'}
            </button>
            <button type="button" className="login-text-btn" onClick={() => setUser(null)}>
              অন্য অ্যাকাউন্ট
            </button>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}
