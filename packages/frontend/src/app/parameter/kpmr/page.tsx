"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { ParameterKpmr, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function KpmrPage() {
  const [items, setItems] = useState<ParameterKpmr[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<ParameterKpmr | null>(null);
  const [form, setForm] = useState({ riskType: "KREDIT", name: "", description: "", period: "" });

  const load = useCallback(async () => {
    const res = await api.get<ParameterKpmr[]>("/parameter/kpmr");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/parameter/kpmr/${selected.id}`, form);
    } else {
      await api.post("/parameter/kpmr", form);
    }
    setShowForm(false);
    setSelected(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this KPMR parameter?")) {
      await api.delete(`/parameter/kpmr/${id}`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - KPMR</h2>
        <button
          onClick={() => { setSelected(null); setForm({ riskType: "KREDIT", name: "", description: "", period: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add KPMR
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
            <button onClick={() => { setSelected(i); setForm({ riskType: i.riskType, name: i.name, description: i.description || "", period: i.period }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit KPMR" : "Add KPMR"}>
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
    </div>
  );
}
