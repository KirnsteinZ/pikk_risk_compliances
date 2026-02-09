"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { WorksheetSourceData, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";

export default function DataSourcePage() {
  const [items, setItems] = useState<WorksheetSourceData[]>([]);
  const [activeTab, setActiveTab] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selected, setSelected] = useState<WorksheetSourceData | null>(null);
  const [form, setForm] = useState({ companyId: "", riskType: "KREDIT", period: "" });

  const load = useCallback(async () => {
    const res = await api.get<WorksheetSourceData[]>("/worksheet/data-source");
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

  const handleCreate = async () => {
    await api.post("/worksheet/data-source", form);
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item?.status === "PUBLISHED") {
      alert("Cannot delete published data source");
      return;
    }
    if (confirm("Delete this data source?")) {
      await api.delete(`/worksheet/data-source/${id}`);
      load();
    }
  };

  const viewDetail = async (item: WorksheetSourceData) => {
    const res = await api.get<WorksheetSourceData>(`/worksheet/data-source/${item.id}`);
    if (res.data) {
      setSelected(res.data);
      setShowDetail(true);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Worksheet - Data Source</h2>
        <button
          onClick={() => { setForm({ companyId: "", riskType: "KREDIT", period: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Create Data Source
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
          { key: "company", label: "Company", render: (i) => i.company?.name || "-" },
          { key: "riskType", label: "Risk Type", render: (i) => RISK_TYPES.find((r) => r.value === i.riskType)?.label || i.riskType },
          { key: "period", label: "Period" },
          { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
        ]}
        data={filtered}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => viewDetail(i)} className="p-1 text-gray-600 hover:text-gray-800"><Eye size={16} /></button>
            <button onClick={() => viewDetail(i)} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(i.id)} className="p-1 text-red-600 hover:text-red-800" disabled={i.status === "PUBLISHED"}><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Create Data Source">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Company ID</label>
            <input value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="Company ID" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={form.riskType} onChange={(e) => setForm({ ...form, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Period</label>
            <input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 2025-12" />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Create</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title={`Data Source - ${selected?.company?.name || ""}`} size="xl">
        {selected && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div><span className="text-gray-500">Company:</span> <span className="font-medium">{selected.company?.name}</span></div>
              <div><span className="text-gray-500">Risk Type:</span> <span className="font-medium">{RISK_TYPES.find((r) => r.value === selected.riskType)?.label}</span></div>
              <div><span className="text-gray-500">Status:</span> <StatusBadge status={selected.status} /></div>
            </div>

            {selected.inherentValues && selected.inherentValues.length > 0 && (
              <div>
                <h4 className="font-semibold mb-2">Inherent Values</h4>
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Sandi Code</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Category</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Value</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Rating</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Petunjuk</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selected.inherentValues.map((v) => (
                      <tr key={v.id}>
                        <td className="px-3 py-2">{v.sandiCode}</td>
                        <td className="px-3 py-2">{v.category}</td>
                        <td className="px-3 py-2">{v.value ?? "-"}</td>
                        <td className="px-3 py-2">{v.qualitativeRating ?? "-"}</td>
                        <td className="px-3 py-2 max-w-xs truncate">{v.petunjukPengisian || "-"}</td>
                        <td className="px-3 py-2">{v.keterangan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selected.kpmrValues && selected.kpmrValues.length > 0 && (
              <div>
                <h4 className="font-semibold mb-2">KPMR Values</h4>
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Sandi Code</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Rating</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Petunjuk</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selected.kpmrValues.map((v) => (
                      <tr key={v.id}>
                        <td className="px-3 py-2">{v.sandiCode}</td>
                        <td className="px-3 py-2">{v.rating ?? "-"}</td>
                        <td className="px-3 py-2 max-w-xs truncate">{v.petunjukPengisian || "-"}</td>
                        <td className="px-3 py-2">{v.keterangan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
