import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export const GoogleSignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();

  const [loadingPending, setLoadingPending] = useState(true);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    mobile: '+91',
    gender: 'male',
    dateOfBirth: '',
    profileFor: 'self',
    termsAccepted: false,
    privacyAccepted: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const loadPending = async () => {
      try {
        const res = await api.get('/auth/google/pending');
        if (res.data?.success && res.data?.data) {
          setGoogleEmail(res.data.data.email);
          setFormData((prev) => ({
            ...prev,
            fullName: res.data.data.fullName || '',
          }));
        }
      } catch {
        setPendingError(
          'Your Google sign-up session expired or is missing. Please click "Continue with Google" again.'
        );
      } finally {
        setLoadingPending(false);
      }
    };
    loadPending();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    if (!formData.termsAccepted || !formData.privacyAccepted) {
      setErrors(['You must accept the Terms of Service and Privacy Notice.']);
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/auth/google/complete-signup', formData);
      if (res.data?.success) {
        await checkAuth();
        navigate('/dashboard');
      }
    } catch (err: any) {
      const apiError = err.response?.data?.error;
      const details = apiError?.details;
      if (Array.isArray(details) && details.length > 0) {
        setErrors(details.map((d: any) => d.message));
      } else if (apiError?.message) {
        setErrors([apiError.message]);
      } else {
        setErrors(['Could not complete Google sign-up. Please check your details and try again.']);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPending) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center text-sm text-slate-500">
        Loading your Google account details...
      </div>
    );
  }

  if (pendingError) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Google Sign-Up Session Expired</h1>
          <p className="text-sm text-slate-600">{pendingError}</p>
          <Link
            to="/register"
            className="inline-block py-2.5 px-5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-lg"
          >
            Back to Registration
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-8 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Complete Your Bandhanika Account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Just a few required matrimonial details to finish setting up your profile.
          </p>
        </div>

        <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="text-xs text-emerald-900">
            <span className="font-semibold">Google Email Verified:</span> {googleEmail}
          </div>
        </div>

        {errors.length > 0 && (
          <div className="mb-5 p-4 rounded-lg border border-rose-200 bg-rose-50">
            <p className="text-sm font-semibold text-rose-700 mb-1">Please fix the following:</p>
            <ul className="list-disc list-inside space-y-1">
              {errors.map((e, i) => (
                <li key={i} className="text-sm text-rose-700">
                  {e}
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              required
            />
          </div>

          <div>
            <label htmlFor="mobile" className="block text-sm font-medium text-slate-700 mb-1">
              Mobile Number (with country code)
            </label>
            <input
              type="tel"
              id="mobile"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              placeholder="+919876543210"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">
                Gender
              </label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm bg-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium text-slate-700 mb-1">
                Date of Birth (18+ required)
              </label>
              <input
                type="date"
                id="dateOfBirth"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="profileFor" className="block text-sm font-medium text-slate-700 mb-1">
              Profile Created For
            </label>
            <select
              id="profileFor"
              name="profileFor"
              value={formData.profileFor}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm bg-white"
            >
              <option value="self">Myself</option>
              <option value="parent">Son / Daughter (Parent)</option>
              <option value="sibling">Brother / Sister</option>
              <option value="relative">Relative / Friend</option>
              <option value="guardian">Legal Guardian</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={formData.termsAccepted}
                onChange={handleChange}
                className="mt-1 rounded text-rose-600 focus:ring-rose-500 h-4 w-4"
                required
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                I agree to the <Link to="/terms" className="font-semibold text-slate-800 underline">Terms of Service</Link>. I confirm that I am aged 18 or older and intend to use this platform for matrimonial purposes only.
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="privacyAccepted"
                checked={formData.privacyAccepted}
                onChange={handleChange}
                className="mt-1 rounded text-rose-600 focus:ring-rose-500 h-4 w-4"
                required
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                I acknowledge the <Link to="/privacy" className="font-semibold text-slate-800 underline">Privacy Notice</Link> under the Digital Personal Data Protection Act, 2023. My contact details remain private by default.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-4 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 transition disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            {submitting ? (
              <span>Creating account...</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Complete Sign Up &amp; Continue</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
