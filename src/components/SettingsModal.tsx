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
      const storedKey = (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') || userApiKey || '';
      setTempKey(storedKey);
      setTempMock(isMockMode);
      setVerificationResult(null);
      setShowKey(false);
    }
    prevOpenRef.current = isSettingsOpen;
  }, [isSettingsOpen, userApiKey, isMockMode]);

  if (!isSettingsOpen) return null;

  const maskPreview = (k: string) => {
    if (!k || k.length <= 10) return 'None';
    return `${k.slice(0, 7)}...${k.slice(-4)}`;
  };

  const handleVerifyKey = async () => {
    const clean = tempKey.trim();
    if (!clean) {
      setVerificationResult({
        success: false,
        valid: false,
        message: 'Please paste an API key first to verify.'
      });
      return;
    }

    // Auto-save the key before verifying so it's never lost
    setUserApiKey(clean);

    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const apiEndpoint = (typeof window !== 'undefined' && window.location.port === '3000')
        ? 'http://127.0.0.1:8788/api/check-key'
        : '/api/check-key';

      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: clean })
      });

      const data = await res.json();
      setVerificationResult(data);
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
    setVerificationResult(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#ebebeb] shadow-2xl p-5 sm:p-6 relative animate-in fade-in zoom-in-95 duration-150 space-y-4 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-[#ebebeb]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#171717] flex items-center justify-center text-white shadow-xs">
              <Key className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-[#171717]">
                Visualizer Studio Engine & Credentials
              </h3>
              <p className="text-xs text-[#8f8f8f]">
                Configure AI generation mode and developer OpenAI credentials.
              </p>
            </div>
          </div>

          <button
            onClick={() => setSettingsOpen(false)}
            className="p-1.5 rounded-lg text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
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
                OpenAI API Key (BYOK)
              </label>
              {tempKey.trim() ? (
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                  Key Active: {maskPreview(tempKey)}
                </span>
              ) : (
                <span className="text-[10px] text-[#8f8f8f] font-mono">No Key Saved</span>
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
                placeholder="sk-proj-..."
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
            <div className={`p-3.5 rounded-xl border text-xs space-y-2 animate-in fade-in ${
              verificationResult.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : verificationResult.quotaExhausted
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-red-50 border-red-200 text-red-950'
            }`}>
              <div className="flex items-start gap-2">
                {verificationResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${
                    verificationResult.quotaExhausted ? 'text-amber-600' : 'text-red-600'
                  }`} />
                )}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold block">
                      {verificationResult.success
                        ? 'Key Active & Funded'
                        : verificationResult.quotaExhausted
                          ? 'Key Valid, but No Balance on this Project'
                          : 'Verification Issue'}
                    </span>
                    {verificationResult.keyPreview && (
                      <span className="text-[10px] font-mono bg-white/70 px-1.5 py-0.5 rounded border border-black/10">
                        {verificationResult.keyPreview}
                      </span>
                    )}
                  </div>
                  
                  <p className="leading-relaxed text-[11px]">{verificationResult.message}</p>

                  {verificationResult.organization && (
                    <div className="text-[10px] font-mono text-[#4d4d4d] flex flex-wrap gap-x-3 gap-y-1 pt-1 border-t border-black/5">
                      <span>Org: <strong>{verificationResult.organization}</strong></span>
                      <span>Project: <strong>{verificationResult.project || 'default'}</strong></span>
                    </div>
                  )}

                  {verificationResult.quotaExhausted && (
                    <div className="space-y-2 pt-1.5">
                      <div className="text-[11px] leading-relaxed bg-white/60 p-2 rounded-lg border border-amber-200">
                        <span className="font-semibold block text-amber-950 mb-0.5">Why you see this error despite having $7 in your account:</span>
                        <ul className="list-disc pl-4 space-y-1 text-amber-900">
                          <li>
                            <strong>Project Spend Limit:</strong> Under OpenAI Project limits, the specific Project (<code>{verificationResult.project || 'default'}</code>) may have a $0 monthly budget limit.
                          </li>
                          <li>
                            <strong>Multiple Organizations:</strong> Your $7 balance might be under a different Organization than <code>{verificationResult.organization}</code>.
                          </li>
                        </ul>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href="https://platform.openai.com/settings/organization/billing"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-square-sm bg-white text-[11px] py-1 px-2.5 inline-flex items-center gap-1 font-semibold text-amber-950 border-amber-300 hover:border-amber-500"
                        >
                          <span>Open OpenAI Billing</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href="https://platform.openai.com/settings/organization/limits"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-square-sm bg-white text-[11px] py-1 px-2.5 inline-flex items-center gap-1 font-semibold text-amber-950 border-amber-300 hover:border-amber-500"
                        >
                          <span>Check Project Limits</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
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
                          className="btn-pill-primary bg-[#171717] text-white text-[11px] py-1 px-3 ml-auto cursor-pointer"
                        >
                          <span>Use Simulated Mode (Zero Cost)</span>
                        </button>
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
