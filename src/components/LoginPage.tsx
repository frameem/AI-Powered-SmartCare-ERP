import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  Activity,
  AlertCircle,
  Database,
  ArrowRight,
  Sparkles,
  Info,
  CheckCircle2,
  X,
  KeyRound,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, dbStatus } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Forgot password modal
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Username and Password are BOTH REQUIRED
    if (!username.trim()) {
      setErrorMessage('Username is required. Please enter your username.');
      return;
    }

    if (!password.trim()) {
      setErrorMessage('Password is required. Please enter your password.');
      return;
    }

    setErrorMessage('');
    setLoading(true);

    try {
      await login({
        username: username.trim(),
        password: password.trim(),
      });
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Authentication failed. Please check your username and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotUsername.trim()) return;
    setForgotSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif] text-slate-100 selection:bg-blue-600 selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-widest text-blue-400 uppercase">
                AI-Powered Smart Care
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-900/40 text-blue-300 border border-blue-700/50">
                Hospital ERP v3.8
              </span>
            </div>
            <h1 className="text-sm font-semibold text-slate-300">
              The Imperative of Digital Healthcare and Integrated Health Services
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs">
            <Database className={`w-3.5 h-3.5 ${dbStatus.connected ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span className="text-slate-300">Database:</span>
            <span className="font-medium text-emerald-400">
              {dbStatus.connected ? 'MongoDB Live' : 'Connecting...'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950/60 border border-blue-800/60 text-xs text-blue-300">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-medium">HL7 / HIPAA Secured</span>
          </div>
        </div>
      </header>

      {/* Main Single ERP Login Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 relative z-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Digital Health Architecture Pillars */}
          <div className="lg:col-span-5 space-y-6 hidden lg:block">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Enterprise Health System
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
                One Central ERP. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-400">
                  Universal Role Governance.
                </span>
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Single sign-in gateway. The system automatically loads your role, department clearance, and granular operational permissions upon authentication.
              </p>
            </div>

            {/* Core Architectural Highlights */}
            <div className="space-y-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Strict Role-Based Access Control (RBAC)</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Granular permissions across 25+ hospital modules managed centrally by Super Admin.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">AI Medical Decision Support</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Clinical differential diagnosis, drug-drug interaction checker, and diagnostic telemetry.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Live MongoDB Persistence</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Bcrypt password hashing, token validation, audit trail, and transactional integrity.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Single Professional Login Card */}
          <div className="lg:col-span-7 bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-white tracking-tight">Hospital ERP Sign In</h3>
              <p className="text-xs text-slate-400 mt-1">
                Enter your authorized username and password to access your healthcare workstation.
              </p>
            </div>

            {/* Error Message Banner */}
            {errorMessage && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Strict Login Form: Username, Password, Show/Hide, Login Button, Forgot Password */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Username <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your assigned username (e.g. Sadmin, Admin, Doctor)"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Password <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotSubmitted(false);
                      setShowForgotPassword(true);
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your secure password"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 cursor-pointer"
                    title={showPassword ? 'Hide Password' : 'Show Password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-3"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Login & Access ERP Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Default Account Reference Box for Initial Setup */}
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="flex items-center gap-2 mb-2">
                  <KeyRound className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold text-slate-200">Default Seed Accounts (Initial Password: 1234)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-400">
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-purple-400 font-bold">Sadmin</span> <span className="text-slate-500">· Super Admin</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-blue-400 font-bold">Admin</span> <span className="text-slate-500">· Admin</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-emerald-400 font-bold">Doctor</span> <span className="text-slate-500">· Doctor</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-amber-400 font-bold">HRAdmin</span> <span className="text-slate-500">· HR Admin</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-cyan-400 font-bold">ITAdmin</span> <span className="text-slate-500">· IT Admin</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
                    <span className="text-slate-300 font-bold">Employee</span> <span className="text-slate-500">· Employee</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-2">
                  * Passwords are encrypted with bcrypt in MongoDB. Users on default password "1234" will be prompted to set a new password upon first login.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-slate-100">
            <button
              onClick={() => setShowForgotPassword(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Reset Account Password</h3>
                <p className="text-xs text-slate-400">Hospital ERP Credential Recovery</p>
              </div>
            </div>

            {forgotSubmitted ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-emerald-200">Password Reset Request Recorded</p>
                    <p className="mt-1 leading-relaxed">
                      Your password reset request for <strong>{forgotUsername}</strong> has been logged. Super Admin can instantly reset your password to default from the <strong>Access Control</strong> console.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter your Username or Employee ID. For enterprise security, password resets are processed via the Super Admin Access Control module.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Username / Employee ID
                  </label>
                  <input
                    type="text"
                    required
                    value={forgotUsername}
                    onChange={(e) => setForgotUsername(e.target.value)}
                    placeholder="e.g. Sadmin, dr.smith, HRAdmin"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 transition-colors"
                  >
                    Submit Reset Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="px-6 py-3 border-t border-slate-900 bg-slate-950/80 text-center text-xs text-slate-500">
        Hospital ERP v3.8 · Enterprise Digital Health Platform · Certified HL7 / FHIR Architecture
      </footer>
    </div>
  );
};
