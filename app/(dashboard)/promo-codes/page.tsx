"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, BadgePercent, X, Info } from "lucide-react";

interface PromoCode {
  id: string;
  code: string;
  active: boolean;
  percentOff: number | null;
  amountOff: number | null; // cents
  currency: string | null;
  duration: string;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAt: number | null; // unix seconds
  created: number;
}

function discountLabel(code: PromoCode): string {
  if (code.percentOff != null) return `-${code.percentOff}%`;
  if (code.amountOff != null) return `-€${(code.amountOff / 100).toFixed(2)}`;
  return "—";
}

function isExpired(code: PromoCode): boolean {
  return code.expiresAt != null && code.expiresAt * 1000 < Date.now();
}

export default function PromoCodesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["promo-codes"],
    queryFn: async () => {
      const res = await fetch("/api/admin/promo-codes");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to load promo codes");
      }
      return (await res.json()).codes as PromoCode[];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const res = await fetch("/api/admin/promo-codes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, active }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update code");
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["promo-codes"] }),
  });

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Promo Codes</h1>
          <p className="text-slate-500 mt-1">
            Discount codes for the monthly membership
          </p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-5 w-5" />
          Add Code
        </button>
      </div>

      {/* How it works */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-8 text-sm text-blue-900">
        <Info className="h-5 w-5 flex-shrink-0 mt-0.5" />
        <p>
          Codes can only be redeemed on the <strong>1-month membership</strong>{" "}
          (€39) and discount <strong>only the first month</strong> — every
          following month renews at full price. Members enter the code on the
          lagym.hr paywall.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-red-700">
          {(error as Error).message}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <BadgePercent className="h-8 w-8 text-primary-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No promo codes yet
          </h3>
          <p className="text-slate-500">
            Create your first discount code for new members
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                <th className="px-6 py-3 font-medium">Code</th>
                <th className="px-6 py-3 font-medium">Discount</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Used</th>
                <th className="px-6 py-3 font-medium">Expires</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((code) => {
                const expired = isExpired(code);
                return (
                  <tr
                    key={code.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-6 py-4 font-mono font-semibold text-slate-900">
                      {code.code}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {discountLabel(code)}
                      <span className="text-slate-400 font-normal">
                        {" "}
                        first month
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                          expired
                            ? "bg-slate-100 text-slate-500"
                            : code.active
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {expired
                          ? "Expired"
                          : code.active
                            ? "Active"
                            : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {code.timesRedeemed}
                      {code.maxRedemptions ? ` / ${code.maxRedemptions}` : ""}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {code.expiresAt
                        ? new Date(code.expiresAt * 1000).toLocaleDateString(
                            "hr-HR"
                          )
                        : "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {!expired && (
                        <button
                          onClick={() =>
                            toggleMutation.mutate({
                              id: code.id,
                              active: !code.active,
                            })
                          }
                          disabled={toggleMutation.isPending}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                            code.active
                              ? "text-red-600 hover:bg-red-50"
                              : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {code.active ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isDialogOpen && (
        <CodeDialog
          onClose={() => setIsDialogOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["promo-codes"] });
            setIsDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}

function CodeDialog({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    discountType: "percent" as "percent" | "amount",
    value: "",
    maxRedemptions: "",
    expiresAt: "",
  });

  const value = parseFloat(formData.value);
  const valid =
    /^[A-Za-z0-9_-]{3,30}$/.test(formData.code.trim()) &&
    !isNaN(value) &&
    value > 0 &&
    (formData.discountType !== "percent" || value <= 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: formData.code.trim().toUpperCase(),
          ...(formData.discountType === "percent"
            ? { percentOff: value }
            : { amountOff: value }),
          ...(formData.maxRedemptions
            ? { maxRedemptions: parseInt(formData.maxRedemptions, 10) }
            : {}),
          ...(formData.expiresAt ? { expiresAt: formData.expiresAt } : {}),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to create code");
      }
      onSuccess();
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Add Promo Code</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Code *
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value.toUpperCase() })
              }
              required
              placeholder="LAGYM20"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none font-mono uppercase"
            />
            <p className="text-xs text-slate-400 mt-1">
              Letters, numbers, - and _ (what members type at checkout)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Discount type
              </label>
              <select
                value={formData.discountType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    discountType: e.target.value as "percent" | "amount",
                  })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none bg-white"
              >
                <option value="percent">Percentage (%)</option>
                <option value="amount">Fixed amount (€)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {formData.discountType === "percent"
                  ? "Percent off *"
                  : "Amount off (€) *"}
              </label>
              <input
                type="number"
                step={formData.discountType === "percent" ? "1" : "0.01"}
                min="0"
                max={formData.discountType === "percent" ? "100" : undefined}
                value={formData.value}
                onChange={(e) =>
                  setFormData({ ...formData, value: e.target.value })
                }
                required
                placeholder={formData.discountType === "percent" ? "20" : "10"}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          {formData.discountType === "percent" && value > 0 && value <= 100 && (
            <p className="text-sm text-slate-500 -mt-2">
              First month: €{(39 * (1 - value / 100)).toFixed(2)} instead of
              €39.00
            </p>
          )}
          {formData.discountType === "amount" && value > 0 && (
            <p className="text-sm text-slate-500 -mt-2">
              First month: €{Math.max(39 - value, 0).toFixed(2)} instead of
              €39.00
            </p>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Max uses
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxRedemptions}
                onChange={(e) =>
                  setFormData({ ...formData, maxRedemptions: e.target.value })
                }
                placeholder="Unlimited"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Valid until
              </label>
              <input
                type="date"
                value={formData.expiresAt}
                onChange={(e) =>
                  setFormData({ ...formData, expiresAt: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !valid}
              className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Code"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
