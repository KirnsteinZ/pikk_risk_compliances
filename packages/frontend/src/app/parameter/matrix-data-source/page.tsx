"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil, Trash2 } from "lucide-react";

interface MatrixDataSource {
  id: string;
  riskType: string;
  sandiCode: string;
  sandiName: string;
  bobot: number;
  isActive: boolean;
}

export default function MatrixDataSourcePage() {
  const [items, setItems] = useState<MatrixDataSource[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<MatrixDataSource | null>(null);
  const [form, setForm] = useState({ riskType: "KREDIT", sandiCode: "", sandiName: "", bobot: 0 });

  const load = useCallback(async () => {
    const res = await api.get<MatrixDataSource[]>("/parameter/matrix-data-source");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/parameter/matrix-data-source/${selected.id}`, form);
    } else {
      await api.post("/parameter/matrix-data-source", form);
    }
    setShowForm(false);
    setSelected(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Delete this entry?")) {
      await api.delete(`/parameter/matrix-data-source/${id}`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - Matrix Data Source</h2>
        <button
          onClick={() => { setSelected(null); setForm({ riskType: "KREDIT", sandiCode: "", sandiName: "", bobot: 0 }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Entry
        </button>
      </div>

      <DataTable
        columns={[
          { key: "riskType", label: "Risk Type", render: (i) => RISK_TYPES.find((r) => r.value === i.riskType)?.label || i.riskType },
          { key: "sandiCode", label: "Sandi Code" },
          { key: "sandiName", label: "Sandi Name" },
          { key: "bobot", label: "Bobot (Weight)", render: (i) => `${i.bobot}%` },
          { key: "isActive", label: "Status", render: (i) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${i.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
              {i.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={items}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => { setSelected(i); setForm({ riskType: i.riskType, sandiCode: i.sandiCode, sandiName: i.sandiName, bobot: i.bobot }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit Entry" : "Add Entry"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={form.riskType} onChange={(e) => setForm({ ...form, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Sandi Code</label>
            <input value={form.sandiCode} onChange={(e) => setForm({ ...form, sandiCode: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Sandi Name</label>
            <input value={form.sandiName} onChange={(e) => setForm({ ...form, sandiName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Bobot (Weight %)</label>
            <input type="number" value={form.bobot} onChange={(e) => setForm({ ...form, bobot: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" min={0} max={100} />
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
