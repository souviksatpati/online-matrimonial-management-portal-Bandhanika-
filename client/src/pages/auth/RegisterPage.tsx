import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton.js';
import { ShieldCheck, UserCheck, Eye, EyeOff, Check, X } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '+91',
    password: '',
    confirmPassword: '',
    gender: 'male',
    dateOfBirth: '',
    profileFor: 'self',
    termsAccepted: false,
    privacyAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Password rules checker for inline guidance
  const pwRules = {
    length: formData.password.length >= 8,
    upper: /[A-Z]/.test(formData.password),
    lower: /[a-z]/.test(formData.password),
    digit: /\d/.test(formData.password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(formData.password),
  };
  const showPwHint = formData.password.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Client-side quick checks
    const clientErrors: string[] = [];
    if (formData.password !== formData.confirmPassword) {
      clientErrors.push('Passwords do not match.');
    }
    if (!formData.termsAccepted || !formData.privacyAccepted) {
      clientErrors.push('You must accept the Terms of Service and Privacy Policy.');
    }
    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/register', formData);
      if (res.data.success) {
        navigate('/verify-otp', {
          state: {
            userId: res.data.data.userId,
            email: formData.email,
            mobile: formData.mobile,
            devEmailOtp: res.data.data.devEmailOtp,
            devMobileOtp: res.data.data.devMobileOtp,
          },
        });
      }
    } catch (err: any) {
      const apiError = err.response?.data?.error;
      const details = apiError?.details;
      if (Array.isArray(details) && details.length > 0) {
        // Show all Zod validation errors
        setErrors(details.map((d: any) => d.message));
      } else if (apiError?.message) {
        setErrors([apiError.message]);
      } else if (err.message === 'Network Error') {
        setErrors(['Cannot connect to the server. Make sure the backend is running on port 5000.']);
      } else {
        setErrors(['Failed to create account. Please check your information and try again.']);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-rose-50 text-rose-600 rounded-full mb-3">
            <UserCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Bandhanika Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Where Every Heart Finds Its Connection &middot; Privacy-first matrimonial portal.
          </p>
        </div>

        {errors.length > 0 && (
          <div className="mb-5 p-4 rounded-lg border border-rose-200 bg-rose-50">
            <p className="text-sm font-semibold text-rose-700 mb-1">Please fix the following:</p>
            <ul className="list-disc list-inside space-y-1">
              {errors.map((e, i) => (
                <li key={i} className="text-sm text-rose-700">{e}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mb-5">
          <GoogleSignInButton label="Sign up with Google" />
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400">or register with email</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Profile For */}
          <div>
            <label htmlFor="profileFor" className="block text-sm font-medium text-slate-700 mb-1">
              Create Profile For <span className="text-rose-500">*</span>
            </label>
            <select
              id="profileFor"
              name="profileFor"
              value={formData.profileFor}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm bg-white"
              required
            >
              <option value="self">Myself</option>
              <option value="parent">Son / Daughter (Parent)</option>
              <option value="sibling">Brother / Sister</option>
              <option value="relative">Relative</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-1">
              Full Legal Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Aarav Sharma"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              required
            />
          </div>

          {/* Gender & Date of Birth */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">
                Gender <span className="text-rose-500">*</span>
              </label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm bg-white"
                required
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium text-slate-700 mb-1">
                Date of Birth (18+ only) <span className="text-rose-500">*</span>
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

          {/* Email Address */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              required
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label htmlFor="mobile" className="block text-sm font-medium text-slate-700 mb-1">
              Mobile Number (with country code) <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              id="mobile"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              placeholder="+919876543210"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm font-mono"
              required
            />
          </div>

          {/* Passwords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min 8 chars, 1 Upper, 1 Special"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 mb-1">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Password strength checklist */}
            {showPwHint && (
              <div className="sm:col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
                <p className="font-semibold text-slate-700">Password requirements:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-600">
                  <span className={pwRules.length ? 'text-emerald-600 flex items-center gap-1 font-medium' : 'text-slate-400 flex items-center gap-1'}>
                    {pwRules.length ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} At least 8 characters
                  </span>
                  <span className={pwRules.upper ? 'text-emerald-600 flex items-center gap-1 font-medium' : 'text-slate-400 flex items-center gap-1'}>
                    {pwRules.upper ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} 1 uppercase letter (A-Z)
                  </span>
                  <span className={pwRules.lower ? 'text-emerald-600 flex items-center gap-1 font-medium' : 'text-slate-400 flex items-center gap-1'}>
                    {pwRules.lower ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} 1 lowercase letter (a-z)
                  </span>
                  <span className={pwRules.digit ? 'text-emerald-600 flex items-center gap-1 font-medium' : 'text-slate-400 flex items-center gap-1'}>
                    {pwRules.digit ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} 1 number (0-9)
                  </span>
                  <span className={pwRules.special ? 'text-emerald-600 flex items-center gap-1 font-medium' : 'text-slate-400 flex items-center gap-1'}>
                    {pwRules.special ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} 1 special character (!@#$...)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Terms & Privacy Consent */}
          <div className="pt-2 space-y-2 border-t border-slate-100">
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
                I agree to the <span className="font-semibold text-slate-800">Terms of Service</span>. I confirm that I am aged 18 or older and intend to use this platform for matrimonial purposes only.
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
                I acknowledge the <span className="font-semibold text-slate-800">Privacy Notice</span> under the Digital Personal Data Protection Act, 2023. My contact details remain private by default.
              </span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 transition disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Creating account...</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Register & Continue to Verification</span>
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-rose-600 hover:text-rose-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

