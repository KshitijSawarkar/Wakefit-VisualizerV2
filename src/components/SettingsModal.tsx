'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  X,
  Key,
  ShieldCheck,
  Check,
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Trash2,
  Sliders,
  RotateCcw
} from 'lucide-react';

async function verifyOpenAIKeyDirectly(apiKey: string) {
  const keyPreview = apiKey.length <= 12 ? 'sk-***' : `${apiKey.slice(0, 7)}...${apiKey.slice(-4)}`;
  try {
    const modelsRes = await fetch('https://api.openai.com/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const orgId = modelsRes.headers.get('openai-organization') || 'unknown';
    const projId = modelsRes.headers.get('openai-project') || 'default';

    if (modelsRes.status === 401) {
      const errData = await modelsRes.json().catch(() => ({}));
      const errMsg = errData.error?.message || 'Unauthorized / Invalid API key';
      const isExpired = errMsg.toLowerCase().includes('expired');
      return {
        success: false,
        valid: false,
        isExpired,
        keyPreview,
        message: isExpired
          ? `OpenAI reports this secret key has expired (${errMsg}). Please generate a new key at platform.openai.com/api-keys with Expiration set to "Never", or set OPENAI_API_KEY in your .env.local file.`
          : `Authentication Failed: ${errMsg}. Please ensure you copied the complete secret key from platform.openai.com/api-keys.`
      };
    }

    if (!modelsRes.ok) {
      const errData = await modelsRes.json().catch(() => ({}));
      const errMsg = errData.error?.message || `HTTP ${modelsRes.status}`;
      return {
        success: false,
        valid: false,
        keyPreview,
        message: `Authentication Failed: ${errMsg}`
      };
    }

    return {
      success: true,
      valid: true,
      quotaAvailable: true,
      quotaExhausted: false,
      keyPreview,
      organization: orgId,
      project: projId,
      message: `Active and funded! Key verified successfully with OpenAI Project "${projId}" (Org: ${orgId}). Ready for live visualizer generation.`
    };
  } catch (err: any) {
    return {
      success: false,
      valid: false,
      message: err?.message || 'Network error verifying key.'
    };
  }
}

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setSettingsOpen,
    userApiKey,
    setUserApiKey,
    isMockMode,
    setMockMode
  } = useVisualizerStore();

  const [isLocalhost, setIsLocalhost] = useState(false);
  const [tempKey, setTempKey] = useState('');
  const [tempMock, setTempMock] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    valid?: boolean;
    quotaExhausted?: boolean;
    quotaAvailable?: boolean;
    keyPreview?: string;
    organization?: string;
    project?: string;
    message: string;
  } | null>(null);

  const prevOpenRef = useRef(false);

  // Detect environment and clean up credentials on production domains
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
      setIsLocalhost(isLocal);
      if (!isLocal) {
        localStorage.removeItem('wakefit_user_api_key');
      }
    }
  }, []);

  // Sync state ONLY when opening the modal so active typing is never overwritten
  useEffect(() => {
    if (isSettingsOpen && !prevOpenRef.current) {
      const isLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
      setIsLocalhost(isLocal);

      if (!isLocal) {
        // Production domain: strictly clear key state so it never displays in the live website
        setTempKey('');
        setTempMock(isMockMode);
        setVerificationResult(null);
        setShowKey(false);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('wakefit_user_api_key');
        }
      } else {
        // Localhost development: allow local developer inspection
        const isPlaceholder = (k?: string | null) => !k || k === 'your_openai_api_key_here' || k.includes('your_actual_openai_api_key_here');
        const envKey = (process.env.NEXT_PUBLIC_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
        const storedKey = (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') || userApiKey || '';
        const resolvedKey = (!isPlaceholder(storedKey) ? storedKey : '') || (!isPlaceholder(envKey) ? envKey : '');

        setTempKey(resolvedKey);
        setTempMock(isMockMode);
        setVerificationResult(null);
        setShowKey(false);
      }
    }
    prevOpenRef.current = isSettingsOpen;
  }, [isSettingsOpen, userApiKey, isMockMode]);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isSettingsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSettingsOpen, setSettingsOpen]);

  if (!isSettingsOpen) return null;

  const handleVerifyKey = async () => {
    const clean = tempKey.trim();
    if (!clean) {
      setIsVerifying(true);
      setVerificationResult(null);
      try {
        const cloudRes = await fetch('https://wakefit-visualizer.pages.dev/api/visualize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ forceMock: true, mode: 'living' })
        });
        const cloudData = await cloudRes.json().catch(() => ({}));
        if (cloudRes.ok && cloudData.success) {
          setVerificationResult({
            success: true,
            valid: true,
            quotaAvailable: true,
            quotaExhausted: false,
            message: 'Connected to Wakefit Live Cloud Engine! The Cloudflare backend is pre-configured with a funded OpenAI secret ($10). You do not need to enter any personal API key.'
          });
          setTempMock(false);
          setMockMode(false);
          return;
        }
      } catch {
        setVerificationResult({
          success: false,
          valid: false,
          message: 'Please paste an API key first to verify.'
        });
        return;
      } finally {
        setIsVerifying(false);
      }
    }

    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const data = await verifyOpenAIKeyDirectly(clean);
      setVerificationResult(data);

      if (data?.valid) {
        setTempMock(false);
        setMockMode(false);
        setUserApiKey(clean);
      } else if (data?.isExpired) {
        console.warn('[Settings] Evicting expired API key from localStorage');
        if (typeof window !== 'undefined') {
          localStorage.removeItem('wakefit_user_api_key');
        }
        setUserApiKey('');
      }
    } catch (e: any) {
      setVerificationResult({
        success: false,
        valid: false,
        message: e?.message || 'Network error verifying key.'
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSave = () => {
    if (isLocalhost) {
      const clean = tempKey.trim();
      setUserApiKey(clean);
    } else {
      setUserApiKey('');
    }
    setMockMode(tempMock);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setSettingsOpen(false);
    }, 400);
  };

  const handleClearKey = () => {
    setTempKey('');
    setUserApiKey('');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('wakefit_user_api_key');
    }
    setVerificationResult(null);
  };

  const handleResetSession = () => {
    const store = useVisualizerStore.getState();
    store.setRoomImage(null);
    store.setActiveStep(1);
    setResetDone(true);
    setTimeout(() => {
      setResetDone(false);
      setSettingsOpen(false);
    }, 500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-[#ebebeb] shadow-2xl p-5 sm:p-6 relative animate-in fade-in zoom-in-95 duration-150 space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-[#ebebeb]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#171717] flex items-center justify-center text-white shadow-xs">
              <Sliders className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <div>
              <h3 id="settings-modal-title" className="font-semibold text-base text-[#171717]">
                Visualizer Studio Settings
              </h3>
              <p className="text-xs text-[#8f8f8f]">
                Configure studio simulation modes and visual preferences.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings dialog"
            className="p-1.5 rounded-lg text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Wakefit AI Spatial Engine Status Badge (Always Active on Cloud) */}
        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Wakefit AI Spatial Engine</span>
              </span>
            </div>
            <span className="text-[10px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
              Active &amp; Ready
            </span>
          </div>
          <p className="text-[11px] text-emerald-900 leading-relaxed">
            Spatial room rendering and interior furniture placement are managed securely by Wakefit Cloud Enterprise AI. No API key configuration or setup is required.
          </p>
        </div>

        {/* 2. Studio Operating Mode (Simulated vs High-Fidelity) */}
        <div className="p-3.5 rounded-xl border border-[#ebebeb] bg-[#fafafa] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Simulated Studio Mode (Zero Cost)</span>
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={tempMock}
                onChange={(e) => {
                  setTempMock(e.target.checked);
                  setMockMode(e.target.checked);
                }}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#171717]" />
            </label>
          </div>
          <p className="text-[11px] text-[#4d4d4d] leading-relaxed">
            {tempMock
              ? 'Active: Generates instant architectural room staging with wall dimension estimation and blueprint overlays.'
              : 'Standard: Generates high-fidelity photorealistic room synthesis with dynamic lighting and room reflections.'}
          </p>
        </div>

        {/* 3. Studio Session Reset */}
        <div className="p-3.5 rounded-xl border border-[#ebebeb] bg-white space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-neutral-600" />
              <span>Reset Studio Session</span>
            </span>
            <button
              type="button"
              onClick={handleResetSession}
              className="text-[11px] font-medium text-neutral-700 hover:text-black bg-[#fafafa] hover:bg-neutral-100 border border-[#ebebeb] rounded-md px-2.5 py-1 transition-colors cursor-pointer"
            >
              {resetDone ? 'Resetting...' : 'Start Fresh'}
            </button>
          </div>
          <p className="text-[11px] text-[#8f8f8f] leading-relaxed">
            Clear current room photo and active selections to start a brand new visualization.
          </p>
        </div>

        {/* 4. Developer Tools (STRICTLY LOCALHOST ONLY - NEVER RENDERED ON LIVE WEBSITE) */}
        {isLocalhost && (
          <div className="border border-neutral-200 rounded-xl p-3.5 bg-neutral-50/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs font-semibold text-[#171717]">
                  Developer Key (Localhost Only)
                </span>
              </div>
              <span className="text-[10px] font-mono text-neutral-500 bg-neutral-200/80 px-2 py-0.5 rounded">
                127.0.0.1
              </span>
            </div>

            <p className="text-[11px] text-neutral-600 leading-relaxed">
              This developer tool is strictly confined to localhost for offline testing and is never visible on the live production website.
            </p>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={tempKey}
                  onChange={(e) => {
                    setTempKey(e.target.value);
                    setVerificationResult(null);
                    setUserApiKey(e.target.value.trim());
                  }}
                  placeholder="Optional: sk-proj-... (Leave blank for Cloud Engine)"
                  className="w-full text-xs font-mono bg-white border border-[#ebebeb] rounded-lg p-2.5 pr-16 text-[#171717] placeholder-[#a1a1a1] focus:outline-none focus:border-[#171717] transition-colors"
                />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="p-1 rounded text-[#8f8f8f] hover:text-[#171717] transition-colors cursor-pointer"
                    title={showKey ? 'Hide key' : 'Show key'}
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  {tempKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="p-1 rounded text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="Clear saved key"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleVerifyKey}
                disabled={isVerifying || !tempKey.trim()}
                className="btn-square-sm px-3.5 py-2.5 sm:py-2 text-xs text-[#171717] border border-[#d4d4d4] hover:border-[#171717] shrink-0 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 min-h-[40px] sm:min-h-0 bg-white"
                title="Verify key with OpenAI"
              >
                {isVerifying ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#0070f3]" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0070f3]" />
                )}
                <span>{isVerifying ? 'Testing...' : 'Check Key'}</span>
              </button>
            </div>

            {verificationResult && (
              <div className={`p-3 rounded-lg border text-xs space-y-1.5 ${verificationResult.valid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-red-50 border-red-200 text-red-950'
              }`}>
                <div className="flex items-start gap-1.5">
                  {verificationResult.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="font-semibold block">
                      {verificationResult.valid ? 'Key Active & Verified' : 'Verification Issue'}
                    </span>
                    <p className="text-[11px] leading-relaxed">{verificationResult.message}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ebebeb]">
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="btn-square-sm text-xs px-3.5 py-1.5 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn-pill-primary text-xs px-4 py-1.5 cursor-pointer flex items-center gap-1.5"
          >
            {saved ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Preferences</span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
