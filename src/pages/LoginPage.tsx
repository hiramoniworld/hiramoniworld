import React, { useEffect, useState } from 'react';
import { ArrowRight, Mail, MailCheck, ShieldCheck } from 'lucide-react';
import { isSignInWithEmailLink } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase/config';
import { useAuth } from '../context/AuthContext';

const EMAIL_STORAGE_KEY = 'hira.emailForSignIn';

export const LoginPage: React.FC = () => {
  const {
    user,
    isAuthorized,
    language,
    authError,
    signInEmailLink,
    signInGoogle,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => {
    if (typeof window === 'undefined') return 'hiramoniworld@gmail.com';
    return window.localStorage.getItem(EMAIL_STORAGE_KEY) || 'hiramoniworld@gmail.com';
  });
  const [submitting, setSubmitting] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [isEmailLinkReturn] = useState(() => isSignInWithEmailLink(auth, window.location.href));

  useEffect(() => {
    if (user && isAuthorized) {
      navigate('/universe', { replace: true });
    }
  }, [user, isAuthorized, navigate]);

  useEffect(() => {
    const storedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY);
    if (storedEmail) setEmail(storedEmail);
    if (isEmailLinkReturn && storedEmail) {
      setSubmitting(true);
      void signInEmailLink(storedEmail).catch(() => undefined).finally(() => setSubmitting(false));
    }
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    clearAuthError();
    setSubmitting(true);
    try {
      await signInEmailLink(email);
      if (!isEmailLinkReturn) setLinkSent(true);
    } catch {
      // The AuthContext displays the actionable error.
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    clearAuthError();
    setGoogleSubmitting(true);
    try {
      await signInGoogle();
    } catch {
      // The AuthContext displays the actionable error.
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const isBn = language === 'bn';

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
      <div className="border border-slate-800 bg-[#0C1120]/95 rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_25px_80px_rgba(0,0,0,0.3)]">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-amber-300/35 bg-amber-300/10 text-amber-200 mb-1">
            <Mail className="w-4 h-4" aria-hidden="true" />
          </div>
          <h1 className="font-editorial text-3xl text-slate-50">
            {isBn ? 'HIRA-তে প্রবেশ' : 'Enter HIRA'}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isBn
              ? 'এখন পাসওয়ার্ড লাগবে না। অনুমোদিত ইমেইলে একটি নিরাপদ sign-in link পাঠানো হবে।'
              : 'No password needed here. A secure sign-in link will be sent to the authorized email address.'}
          </p>
        </div>

        {authError ? (
          <div role="alert" className="border border-rose-500/40 bg-rose-500/10 rounded-lg p-3 text-xs text-rose-200 space-y-2">
            <p>{authError}</p>
            <a
              href="https://console.firebase.google.com/project/gen-lang-client-0067104664/authentication/providers"
              target="_blank"
              rel="noreferrer"
              className="inline-flex underline underline-offset-2 text-amber-200 hover:text-amber-100"
            >
              Open Firebase sign-in providers
            </a>
            <p className="text-rose-100/80">Or use the Google sign-in button below while Email Link is being enabled.</p>
          </div>
        ) : null}

        {linkSent ? (
          <div className="border border-emerald-400/30 bg-emerald-400/10 rounded-xl p-4 space-y-2 text-sm text-emerald-100">
            <div className="flex items-center gap-2 font-medium">
              <MailCheck className="w-4 h-4" />
              {isBn ? 'ইমেইল পাঠানো হয়েছে' : 'Sign-in link sent'}
            </div>
            <p className="text-xs leading-relaxed text-emerald-100/80">
              {isBn
                ? email + ' ঠিকানার inbox খুলে link-এ ক্লিক করো। একই browser-এ link খুললে স্বয়ংক্রিয়ভাবে প্রবেশ হবে।'
                : 'Open the inbox for ' + email + ' and click the link. Opening it in this browser will finish sign-in automatically.'}
            </p>
          </div>
        ) : null}

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs text-slate-300">
              {isBn ? 'অনুমোদিত ইমেইল' : 'Authorized email'}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full px-3.5 py-3 rounded-lg bg-[#060810] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300 outline-none"
              placeholder="name@example.com"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-amber-300 text-slate-950 font-semibold text-sm hover:bg-amber-200 disabled:opacity-50 transition-colors"
          >
            {submitting
              ? (isBn ? 'যাচাই হচ্ছে…' : 'Verifying…')
              : isEmailLinkReturn
              ? (isBn ? 'প্রবেশ সম্পন্ন করো' : 'Finish sign-in')
              : (isBn ? 'পাসওয়ার্ড ছাড়া প্রবেশের link পাঠাও' : 'Send passwordless sign-in link')}
            {!submitting ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : null}
          </button>
        </form>

        <div className="relative flex items-center gap-3 text-[10px] text-slate-600">
          <span className="h-px flex-1 bg-slate-800" />
          <span>{isBn ? 'অথবা' : 'OR'}</span>
          <span className="h-px flex-1 bg-slate-800" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={googleSubmitting}
          className="w-full py-3 rounded-lg border border-slate-700 bg-[#080d1b] text-sm text-slate-200 hover:border-amber-300/40 hover:bg-slate-800/50 disabled:opacity-50 transition-colors"
        >
          {googleSubmitting
            ? (isBn ? 'Google-এ যাচাই হচ্ছে…' : 'Connecting to Google…')
            : (isBn ? 'Google দিয়ে প্রবেশ করো' : 'Continue with Google')}
        </button>

        <div className="flex items-start gap-2.5 border-t border-slate-800 pt-4 text-[11px] text-slate-500 leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300/70 mt-0.5" />
          <p>
            {isBn
              ? 'শুধু অনুমোদিত Hira account প্রবেশ করতে পারবে। Admin portal আলাদা server verification ও Admin sign-in দিয়ে সুরক্ষিত থাকবে।'
              : 'Only the authorized Hira account can enter. The Admin Portal keeps its separate server-verified sign-in.'}
          </p>
        </div>
      </div>
    </div>
  );
};
