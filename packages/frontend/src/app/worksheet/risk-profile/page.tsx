"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { WorksheetRiskProfile, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { Plus, Eye, RefreshCw, Trash2 } from "lucide-react";

export default function RiskProfilePage() {
  const [items, setItems] = useState<WorksheetRiskProfile[]>([]);
  const [activeTab, setActiveTab] = useState("ALL");
  const [showDetail, setShowDetail] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [selected, setSelected] = useState<WorksheetRiskProfile | null>(null);
  const [adjustForm, setAdjustForm] = useState({ riskType: "KREDIT", dimension: "INHERENT", originalValue: 0, adjustedValue: 0, reason: "" });
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    const res = await api.get<WorksheetRiskProfile[]>("/worksheet/risk-profile");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = activeTab === "ALL" ? items : items.filter((i) => i.status === activeTab);

  const tabs = [
    { key: "ALL", label: "All" },
    { key: "PUBLISHED", label: "Published" },
    { key: "SUBMITTED", label: "Status Approval" },
    { key: "DRAFT", label: "Draft" },
  ];

  const handleGenerate = async () => {
    setGenerating(true);
    await api.post("/worksheet/risk-profile/generate", { period: "2025-12" });
    await load();
    setGenerating(false);
  };

  const viewDetail = async (item: WorksheetRiskProfile) => {
    const res = await api.get<WorksheetRiskProfile>(`/worksheet/risk-profile/${item.id}`);
    if (res.data) {
      setSelected(res.data);
      setShowDetail(true);
    }
  };

  const handleRecalculate = async (riskType: string) => {
    if (selected) {
      await api.post(`/worksheet/risk-profile/${selected.id}/recalculate`, { riskType });
      const res = await api.get<WorksheetRiskProfile>(`/worksheet/risk-profile/${selected.id}`);
      if (res.data) setSelected(res.data);
    }
  };

  const handleAdjust = async () => {
    if (selected) {
      await api.post(`/worksheet/risk-profile/${selected.id}/adjustment`, adjustForm);
      const res = await api.get<WorksheetRiskProfile>(`/worksheet/risk-profile/${selected.id}`);
      if (res.data) setSelected(res.data);
      setShowAdjust(false);
    }
  };

  const handleDelete = async (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item?.status !== "DRAFT") {
      alert("Can only delete draft risk profiles");
      return;
    }
    if (confirm("Delete this draft risk profile?")) {
      await api.delete(`/worksheet/risk-profile/${id}`);
      load();
    }
  };

  const ratingColor = (rating?: number) => {
    if (!rating) return "text-gray-400";
    if (rating <= 2) return "text-green-600";
    if (rating <= 3) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Worksheet - Risk Profile</h2>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus size={16} /> Generate Risk Profile
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === tab.key ? "bg-blue-600 text-white" : "bg-white border hover:bg-gray-50"}`}
          >
            {tab.label} ({tab.key === "ALL" ? items.length : items.filter((i) => i.status === tab.key).length})
          </button>
        ))}
      </div>

      <DataTable
        columns={[
          { key: "period", label: "Period" },
          { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
          { key: "scores", label: "Risk Types", render: (i) => `${i.scores?.length || 0} risks` },
        ]}
        data={filtered}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => viewDetail(i)} className="p-1 text-gray-600 hover:text-gray-800"><Eye size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800" disabled={i.status !== "DRAFT"}><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title={`Risk Profile - ${selected?.period}`} size="xl">
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <StatusBadge status={selected.status} />
                <span className="text-sm text-gray-500">Period: {selected.period}</span>
              </div>
              {selected.status === "DRAFT" && (
                <button
                  onClick={() => setShowAdjust(true)}
                  className="px-3 py-1.5 text-sm bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
                >
                  Add Adjustment
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Risk Type</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Inherent Score</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Inherent Rating</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">KPMR Score</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">KPMR Rating</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Composite Score</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Composite Rating</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Final Rating</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">PIC Status</th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {selected.scores?.map((s) => (
                    <tr key={s.id}>
                      <td className="px-3 py-2 font-medium">{RISK_TYPES.find((r) => r.value === s.riskType)?.label || s.riskType}</td>
                      <td className="px-3 py-2 text-center font-mono">{s.inherentScore?.toFixed(2) ?? "-"}</td>
                      <td className={`px-3 py-2 text-center font-bold ${ratingColor(s.inherentRating)}`}>{s.inherentRating ?? "-"}</td>
                      <td className="px-3 py-2 text-center font-mono">{s.kpmrScore?.toFixed(2) ?? "-"}</td>
                      <td className={`px-3 py-2 text-center font-bold ${ratingColor(s.kpmrRating)}`}>{s.kpmrRating ?? "-"}</td>
                      <td className="px-3 py-2 text-center font-mono">{s.compositeScore?.toFixed(2) ?? "-"}</td>
                      <td className={`px-3 py-2 text-center font-bold ${ratingColor(s.compositeRating)}`}>{s.compositeRating ?? "-"}</td>
                      <td className={`px-3 py-2 text-center font-bold ${ratingColor(s.finalRating)}`}>{s.finalRating ?? "-"}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${s.picStatus === "SUCCESS" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {s.picStatus === "SUCCESS" ? "Success" : "In Progress"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {selected.status === "DRAFT" && (
                          <button onClick={() => handleRecalculate(s.riskType)} className="p-1 text-blue-600 hover:text-blue-800" title="Re-calculate">
                            <RefreshCw size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selected.adjustments && selected.adjustments.length > 0 && (
              <div>
                <h4 className="font-semibold mb-2">Adjustments</h4>
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Risk Type</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Dimension</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Original</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Adjusted</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selected.adjustments.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3 py-2">{RISK_TYPES.find((r) => r.value === a.riskType)?.label}</td>
                        <td className="px-3 py-2">{a.dimension}</td>
                        <td className="px-3 py-2 font-mono">{a.originalValue}</td>
                        <td className="px-3 py-2 font-mono">{a.adjustedValue}</td>
                        <td className="px-3 py-2">{a.reason || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal isOpen={showAdjust} onClose={() => setShowAdjust(false)} title="Add Adjustment">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={adjustForm.riskType} onChange={(e) => setAdjustForm({ ...adjustForm, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Dimension</label>
            <select value={adjustForm.dimension} onChange={(e) => setAdjustForm({ ...adjustForm, dimension: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="INHERENT">Inherent</option>
              <option value="KPMR">KPMR</option>
              <option value="KOMPOSIT">Komposit</option>
              <option value="FINAL_RATING">Final Rating</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Original Value</label>
              <input type="number" step="0.01" value={adjustForm.originalValue} onChange={(e) => setAdjustForm({ ...adjustForm, originalValue: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Adjusted Value</label>
              <input type="number" step="0.01" value={adjustForm.adjustedValue} onChange={(e) => setAdjustForm({ ...adjustForm, adjustedValue: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Reason</label>
            <textarea value={adjustForm.reason} onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowAdjust(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleAdjust} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Adjustment</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
