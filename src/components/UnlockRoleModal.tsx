'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { AccountPlan, StakeholderProfile } from '@/lib/types';

interface UnlockRoleModalProps {
  plan: AccountPlan;
  member: StakeholderProfile;
  onClose: () => void;
  onUnlocked: (updatedPlan: AccountPlan, unlockedTouchIds: string[]) => void;
}

export function UnlockRoleModal({
  plan,
  member,
  onClose,
  onUnlocked,
}: UnlockRoleModalProps) {
  const [name, setName] = useState('');
  const [title, setTitle] = useState(
    member.roleId === 'risk_compliance'
      ? 'Chief Information Security Officer (CISO)'
      : member.roleId === 'technical_evaluator'
        ? 'Chief Technology Officer'
        : member.roleId === 'economic_buyer'
          ? 'Chief Digital Officer'
          : 'Head of Customer Experience'
  );
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceNote, setSourceNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/unlock-role', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          plan,
          roleId: member.roleId,
          name: name.trim(),
          title: title.trim(),
          sourceUrl: sourceUrl.trim() || undefined,
          sourceNote: sourceNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        plan?: AccountPlan;
        unlockedTouchIds?: string[];
        error?: string;
      };
      if (!res.ok || !json.ok || !json.plan) {
        throw new Error(json.error || `Failed (${res.status})`);
      }
      onUnlocked(json.plan, json.unlockedTouchIds || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/35 flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-borderwarm shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.09em] text-forest font-semibold">
              <UserPlus className="w-3.5 h-3.5" />
              Human-in-the-Loop Role Verification
            </div>
            <h3 className="font-serif text-[22px] font-medium text-ink leading-tight mt-0.5">
              Unlock {member.roleLabel} — {plan.companyName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone hover:text-ink hover:bg-sand/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-amberline-soft/40 border border-amberline/30 p-3.5 text-[12.5px] text-ink">
            Because public search did not verify a current executive for this role, the system left it <strong>UNFILLED</strong>. Enter a confirmed referral or filing contact below to immediately draft and unlock its blocked sequence touch(es) and re-check cross-account overlaps.
          </div>

          <div>
            <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
              Verified Executive Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rajesh Kulkarni"
              className="w-full rounded-xl border border-borderwarm bg-ivory px-3.5 py-2.5 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>

          <div>
            <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
              Exact Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-borderwarm bg-ivory px-3.5 py-2.5 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                LinkedIn / Filing URL (Optional)
              </label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-borderwarm bg-ivory px-3 py-2 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                Verification Source Note
              </label>
              <input
                type="text"
                value={sourceNote}
                onChange={(e) => setSourceNote(e.target.value)}
                placeholder="e.g. Referred by InPrime CISO"
                className="w-full rounded-xl border border-borderwarm bg-ivory px-3 py-2 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
          </div>

          {error && (
            <div className="text-[12.5px] font-medium text-terracotta">{error}</div>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-olive">
              <ShieldCheck className="w-3.5 h-3.5 text-forest" />
              Drafts remain human-review only
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg text-[13px] text-olive hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !name.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-forest text-white text-[13px] font-medium hover:bg-ink disabled:opacity-55 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Drafting &amp; Unlocking...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Verify &amp; Unlock Touch
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
