"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil, Trash2 } from "lucide-react";

interface MatrixProfilRisiko {
  id: string;
  riskType: string;
  inherentWeight: number;
  kpmrWeight: number;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
}

export default function MatrixPage() {
  const [items, setItems] = useState<MatrixProfilRisiko[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<MatrixProfilRisiko | null>(null);
  const [form, setForm] = useState({ riskType: "KREDIT", inherentWeight: 50, kpmrWeight: 50, effectiveFrom: "" });

  const load = useCallback(async () => {
    const res = await api.get<MatrixProfilRisiko[]>("/parameter/matrix-profil-risiko");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/parameter/matrix-profil-risiko/${selected.id}`, form);
    } else {
      await api.post("/parameter/matrix-profil-risiko", form);
    }
    setShowForm(false);
    setSelected(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this matrix entry?")) {
      await api.delete(`/parameter/matrix-profil-risiko/${id}`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - Matrix Profil Risiko</h2>
        <button
          onClick={() => { setSelected(null); setForm({ riskType: "KREDIT", inherentWeight: 50, kpmrWeight: 50, effectiveFrom: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Matrix
        </button>
      </div>

      <DataTable
        columns={[
          { key: "riskType", label: "Risk Type", render: (i) => RISK_TYPES.find((r) => r.value === i.riskType)?.label || i.riskType },
          { key: "inherentWeight", label: "Inherent Weight (%)", render: (i) => `${i.inherentWeight}%` },
          { key: "kpmrWeight", label: "KPMR Weight (%)", render: (i) => `${i.kpmrWeight}%` },
          { key: "effectiveFrom", label: "Effective From" },
          { key: "isActive", label: "Status", render: (i) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${i.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
              {i.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={items}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => { setSelected(i); setForm({ riskType: i.riskType, inherentWeight: i.inherentWeight, kpmrWeight: i.kpmrWeight, effectiveFrom: i.effectiveFrom }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit Matrix" : "Add Matrix"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={form.riskType} onChange={(e) => setForm({ ...form, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Inherent Weight (%)</label>
              <input type="number" value={form.inherentWeight} onChange={(e) => setForm({ ...form, inherentWeight: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" min={0} max={100} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">KPMR Weight (%)</label>
              <input type="number" value={form.kpmrWeight} onChange={(e) => setForm({ ...form, kpmrWeight: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" min={0} max={100} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Effective From</label>
            <input type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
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
