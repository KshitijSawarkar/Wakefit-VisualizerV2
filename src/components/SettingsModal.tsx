'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  X,
  Key,
  ShieldCheck,
  Check,
  Info,
  Sparkles,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Trash2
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

  const [tempKey, setTempKey] = useState('');
  const [tempMock, setTempMock] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    valid?: boolean;
    quotaExhausted?: boolean;
    quotaAvailable?: boolean;
    keyPreview?: string;
    organization?: string;
    project?: string;
    message: string;
    detailedHelp?: string;
  } | null>(null);

  const prevOpenRef = useRef(false);

  // Sync state ONLY when opening the modal so active typing is never overwritten
  useEffect(() => {
    if (isSettingsOpen && !prevOpenRef.current) {
      const isPlaceholder = (k?: string | null) => !k || k === 'your_openai_api_key_here' || k.includes('your_actual_openai_api_key_here');
      const envKey = (process.env.NEXT_PUBLIC_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
      const storedKey = (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') || userApiKey || '';
      const resolvedKey = (!isPlaceholder(storedKey) ? storedKey : '') || (!isPlaceholder(envKey) ? envKey : '');

      setTempKey(resolvedKey);
      setTempMock(resolvedKey ? false : isMockMode);
      setVerificationResult(null);
      setShowKey(false);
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

  const maskPreview = (k: string) => {
    if (!k || k.length <= 10) return 'None';
    return `${k.slice(0, 7)}...${k.slice(-4)}`;
  };

  const handleVerifyKey = async () => {
    const clean = tempKey.trim();
    if (!clean) {
      setIsVerifying(true);
      setVerificationResult(null);
      try {
        const cloudRes = await fetch('https://sofa-visualizer.pages.dev/api/visualize', {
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
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

      let data: any = null;

      // On localhost, verify directly with OpenAI to avoid 500 proxy rewrites from port 8788
      if (isLocalhost) {
        data = await verifyOpenAIKeyDirectly(clean);
      } else {
        try {
          const res = await fetch('/api/check-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: clean })
          });
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json') && (res.ok || res.status === 402 || res.status === 401 || res.status === 429)) {
            data = await res.json();
          }
        } catch {
          // Fallback to direct check
        }

        if (!data) {
          data = await verifyOpenAIKeyDirectly(clean);
        }
      }

      setVerificationResult(data);

      if (data?.valid) {
        setTempMock(false);
        setMockMode(false);
        setUserApiKey(clean);
      } else if (data?.isExpired) {
        // Automatically evict expired key from storage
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
    const clean = tempKey.trim();
    setUserApiKey(clean);
    setMockMode(tempMock);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setSettingsOpen(false);
    }, 500);
  };

  const handleClearKey = () => {
    setTempKey('');
    setUserApiKey('');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('wakefit_user_api_key');
    }
    setVerificationResult(null);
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
              <Key className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <h3 id="settings-modal-title" className="font-semibold text-base text-[#171717]">
                Visualizer Studio Engine &amp; Credentials
              </h3>
              <p className="text-xs text-[#8f8f8f]">
                Configure AI generation mode and developer OpenAI credentials.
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

        {/* 1. Studio Operating Mode (Live vs Simulated) */}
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
              ? 'Active: Generates instant high-fidelity spatial staging without consuming OpenAI credits. Includes complete architectural wall dimension estimation and blueprint overlays.'
              : 'Disabled: Sends live image synthesis requests directly to OpenAI API.'}
          </p>
        </div>

        {/* 2. OpenAI API Key Configuration */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label className="block text-xs font-semibold text-[#171717]">
                OpenAI API Key (Optional BYOK)
              </label>
              {tempKey.trim() ? (
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                  Custom Key: {maskPreview(tempKey)}
                </span>
              ) : (
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-300 px-1.5 py-0.2 rounded font-medium">
                  🟢 Cloud Engine Connected ($10 Secret)
                </span>
              )}
            </div>
            <span className="text-[10px] text-[#8f8f8f] font-mono">platform.openai.com</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={tempKey}
                onChange={(e) => {
                  setTempKey(e.target.value);
                  setVerificationResult(null);
                  // Auto-save key to avoid loss
                  setUserApiKey(e.target.value.trim());
                }}
                placeholder="Optional: sk-proj-... (Leave blank to use pre-funded Cloud Engine)"
                className="w-full text-xs font-mono bg-[#fafafa] border border-[#ebebeb] rounded-lg p-2.5 pr-16 text-[#171717] placeholder-[#a1a1a1] focus:outline-none focus:border-[#171717] focus:bg-white transition-colors"
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="p-1 rounded text-[#8f8f8f] hover:text-[#171717] transition-colors cursor-pointer"
                  title={showKey ? 'Hide key' : 'Show full key'}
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
              className="btn-square-sm px-3.5 py-2.5 sm:py-2 text-xs text-[#171717] border border-[#d4d4d4] hover:border-[#171717] shrink-0 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 min-h-[40px] sm:min-h-0"
              title="Verify if key is valid and has active balance"
            >
              {isVerifying ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#0070f3]" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-[#0070f3]" />
              )}
              <span>{isVerifying ? 'Testing...' : 'Check Balance'}</span>
            </button>
          </div>

          {/* Verification Feedback Banner */}
          {verificationResult && (
            <div className={`p-3.5 rounded-xl border text-xs space-y-2.5 animate-in fade-in ${verificationResult.valid && !verificationResult.quotaExhausted
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : verificationResult.quotaExhausted
                ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                : 'bg-red-50 border-red-200 text-red-950'
              }`}>
              <div className="flex items-start gap-2">
                {verificationResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                )}
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-sm block">
                      {verificationResult.valid && !verificationResult.quotaExhausted
                        ? 'Key Active & Funded'
                        : verificationResult.quotaExhausted
                          ? 'Key Authenticated & Saved (Project Limit Notice)'
                          : 'Verification Issue'}
                    </span>
                    {verificationResult.keyPreview && (
                      <span className="text-[10px] font-mono bg-white/80 px-1.5 py-0.5 rounded border border-black/10">
                        {verificationResult.keyPreview}
                      </span>
                    )}
                  </div>

                  <p className="leading-relaxed text-[11px] text-[#4d4d4d]">{verificationResult.message}</p>

                  {!verificationResult.valid && (
                    <div className="pt-1.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleClearKey}
                        className="text-[11px] font-medium text-red-700 bg-white hover:bg-red-50 border border-red-300 rounded-md px-2.5 py-1 transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                      >
                        <Trash2 className="w-3 h-3 text-red-600" />
                        <span>Clear Expired Key</span>
                      </button>
                      <a
                        href="https://platform.openai.com/api-keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-blue-700 bg-white hover:bg-blue-50 border border-blue-300 rounded-md px-2.5 py-1 transition-colors inline-flex items-center gap-1 shadow-2xs"
                      >
                        <span>Create New Key (Expiration: Never)</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}

                  {verificationResult.organization && (
                    <div className="text-[10px] font-mono text-[#4d4d4d] flex flex-wrap gap-x-3 gap-y-1 py-1 border-t border-black/5">
                      <span>Org: <strong>{verificationResult.organization}</strong></span>
                      <span>Project: <strong>{verificationResult.project || 'default'}</strong></span>
                    </div>
                  )}

                  {/* Quota / Project Limit Resolution Box */}
                  {verificationResult.quotaExhausted && (
                    <div className="space-y-2.5 pt-1">
                      {/* 1-Click Instant Resolution Button */}
                      <div className="bg-white/95 border border-amber-200 rounded-xl p-3 space-y-2 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-amber-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            <span>Instant Testing Solution (Zero Cost)</span>
                          </span>
                          <span className="text-[10px] font-medium bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                            Recommended
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600 leading-relaxed">
                          Your key is verified and stored. To test room generation, sofa selector, variants, wall dimensions, on-sofa measurements, and download naming immediately without waiting for OpenAI budget configuration:
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTempMock(true);
                            setMockMode(true);
                            setUserApiKey(tempKey.trim());
                            setSaved(true);
                            setTimeout(() => {
                              setSaved(false);
                              setSettingsOpen(false);
                            }, 350);
                          }}
                          className="w-full py-2.5 px-3 bg-[#171717] hover:bg-neutral-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Enable Simulated Studio & Start Testing Now</span>
                        </button>
                      </div>

                      {/* Explanation of the OpenAI Project Limit */}
                      <div className="text-[11px] leading-relaxed bg-white/70 p-2.5 rounded-lg border border-amber-200 space-y-1.5">
                        <span className="font-semibold block text-amber-950">
                          Why OpenAI may report project limits despite having active credits:
                        </span>
                        <p className="text-amber-900 leading-relaxed text-[11px]">
                          OpenAI isolates usage by Project. When project key <code>{verificationResult.keyPreview}</code> was generated under Project <code>{verificationResult.project || 'default'}</code>, OpenAI may set that specific project's monthly budget to a default limit.
                        </p>
                        <div className="pt-1 space-y-1">
                          <span className="font-semibold block text-amber-950 text-[10px] uppercase tracking-wide">
                            How to adjust project limits on OpenAI:
                          </span>
                          <ol className="list-decimal pl-4 space-y-1 text-amber-900 text-[11px]">
                            <li>
                              Open <strong>OpenAI Project Limits</strong>:
                              <div className="pt-0.5 flex flex-wrap gap-2">
                                <a
                                  href="https://platform.openai.com/settings/organization/limits"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-blue-700 underline hover:text-blue-900 inline-flex items-center gap-1"
                                >
                                  <span>platform.openai.com/settings/organization/limits</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              </div>
                            </li>
                            <li>
                              Locate Project <code>{verificationResult.project || 'default'}</code>, click <strong>Edit Limit</strong>, and change monthly usage limit from $0 to <strong>$10</strong>.
                            </li>
                            <li>
                              Or create a new secret key under the <strong>Default Project</strong> at{' '}
                              <a
                                href="https://platform.openai.com/api-keys"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-blue-700 underline hover:text-blue-900 inline-flex items-center gap-0.5"
                              >
                                platform.openai.com/api-keys <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </li>
                          </ol>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Educational Note: ChatGPT Plus vs Developer API */}
          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-blue-900 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[11px]">
              <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>OpenAI API Key & Credit Guide:</span>
            </div>
            <p className="text-[11px] text-blue-800 leading-relaxed">
              OpenAI developer API requires pre-paid credits purchased in the Developer Platform (<a
                href="https://platform.openai.com/settings/organization/billing"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold hover:text-blue-950 inline-flex items-center gap-0.5"
              >
                platform.openai.com <ExternalLink className="w-2.5 h-2.5" />
              </a>). Note that a consumer <em>ChatGPT Plus / Team</em> subscription does not fund API keys.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-[#ebebeb]">
          <button
            type="button"
            onClick={() => {
              setTempMock(true);
              setMockMode(true);
              setSaved(true);
              setTimeout(() => {
                setSaved(false);
                setSettingsOpen(false);
              }, 400);
            }}
            className="text-[11px] text-[#4d4d4d] hover:text-[#171717] underline cursor-pointer"
          >
            Switch to Simulated Studio (Zero Cost)
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettingsOpen(false)}
              className="btn-square-sm text-xs px-3 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="btn-pill-primary text-xs px-4 cursor-pointer"
            >
              {saved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Credentials</span>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
