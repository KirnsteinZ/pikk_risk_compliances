"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { ParameterInheren, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";

export default function InherenPage() {
  const [items, setItems] = useState<ParameterInheren[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showThresholds, setShowThresholds] = useState(false);
  const [selected, setSelected] = useState<ParameterInheren | null>(null);
  const [form, setForm] = useState({ riskType: "KREDIT", name: "", description: "", period: "" });

  const load = useCallback(async () => {
    const res = await api.get<ParameterInheren[]>("/parameter/inheren");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/parameter/inheren/${selected.id}`, form);
    } else {
      await api.post("/parameter/inheren", form);
    }
    setShowForm(false);
    setSelected(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this parameter?")) {
      await api.delete(`/parameter/inheren/${id}`);
      load();
    }
  };

  const viewThresholds = async (item: ParameterInheren) => {
    const res = await api.get<ParameterInheren>(`/parameter/inheren/${item.id}`);
    if (res.data) {
      setSelected(res.data);
      setShowThresholds(true);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - Inheren</h2>
        <button
          onClick={() => { setSelected(null); setForm({ riskType: "KREDIT", name: "", description: "", period: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Parameter
        </button>
      </div>

      <DataTable
        columns={[
          { key: "riskType", label: "Risk Type", render: (i) => RISK_TYPES.find((r) => r.value === i.riskType)?.label || i.riskType },
          { key: "name", label: "Name" },
          { key: "period", label: "Period" },
          { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
        ]}
        data={items}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => viewThresholds(i)} className="p-1 text-gray-600 hover:text-gray-800"><Eye size={16} /></button>
            <button onClick={() => { setSelected(i); setForm({ riskType: i.riskType, name: i.name, description: i.description || "", period: i.period }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800" disabled={i.status === "PUBLISHED"}><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit Inheren Parameter" : "Add Inheren Parameter"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={form.riskType} onChange={(e) => setForm({ ...form, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Period</label>
            <input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 2025-12" />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showThresholds} onClose={() => setShowThresholds(false)} title="Scoring Guidelines (Thresholds)" size="xl">
        {selected?.thresholds && selected.thresholds.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Sandi Code</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Sandi Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Min</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Max</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Guide Text</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Rating</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {selected.thresholds.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2 text-sm">{t.sandiCode}</td>
                    <td className="px-4 py-2 text-sm">{t.sandiName}</td>
                    <td className="px-4 py-2 text-sm">{t.minValue ?? "-"}</td>
                    <td className="px-4 py-2 text-sm">{t.maxValue ?? "-"}</td>
                    <td className="px-4 py-2 text-sm max-w-xs truncate">{t.guideText || "-"}</td>
                    <td className="px-4 py-2 text-sm">{t.rating ?? "-"}</td>
                    <td className="px-4 py-2 text-sm">{t.mappedScore ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">No thresholds configured</p>
        )}
      </Modal>
    </div>
  );
}
