"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { DatasourceCode, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil, Users } from "lucide-react";

interface PicMapping {
  assignmentMode: string;
  companyType?: string;
  companyId?: string;
}

export default function SandiAcuanPage() {
  const [items, setItems] = useState<DatasourceCode[]>([]);
  const [activeTab, setActiveTab] = useState<"INHERENT" | "KPMR">("INHERENT");
  const [showForm, setShowForm] = useState(false);
  const [showPic, setShowPic] = useState(false);
  const [selected, setSelected] = useState<DatasourceCode | null>(null);
  const [form, setForm] = useState({ code: "", name: "", riskType: "KREDIT", category: "INHERENT", aggregationMethod: "SUM", petunjukPengisian: "" });
  const [picForm, setPicForm] = useState<PicMapping>({ assignmentMode: "ALL_LJK" });

  const load = useCallback(async () => {
    const res = await api.get<DatasourceCode[]>("/parameter/sandi-acuan");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = items.filter((i) => i.category === activeTab);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/parameter/sandi-acuan/${selected.id}`, form);
    } else {
      await api.post("/parameter/sandi-acuan", form);
    }
    setShowForm(false);
    setSelected(null);
    load();
  };

  const handleSavePic = async () => {
    if (selected) {
      await api.put(`/parameter/sandi-acuan/${selected.id}/pic-mapping`, picForm);
      setShowPic(false);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - Sandi Acuan</h2>
        <button
          onClick={() => { setSelected(null); setForm({ code: "", name: "", riskType: "KREDIT", category: activeTab, aggregationMethod: "SUM", petunjukPengisian: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Sandi Acuan
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {(["INHERENT", "KPMR"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === tab ? "bg-blue-600 text-white" : "bg-white border hover:bg-gray-50"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "riskType", label: "Risk Type", render: (i) => RISK_TYPES.find((r) => r.value === i.riskType)?.label || i.riskType },
          { key: "aggregationMethod", label: "Aggregation" },
          { key: "isActive", label: "Status", render: (i) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${i.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
              {i.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={filtered}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => { setSelected(i); setPicForm({ assignmentMode: "ALL_LJK" }); setShowPic(true); }} className="p-1 text-green-600 hover:text-green-800" title="PIC Assignment"><Users size={16} /></button>
            <button onClick={() => { setSelected(i); setForm({ code: i.code, name: i.name, riskType: i.riskType, category: i.category, aggregationMethod: i.aggregationMethod, petunjukPengisian: i.petunjukPengisian || "" }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit Sandi Acuan" : "Add Sandi Acuan"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Code</label>
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Risk Type</label>
            <select value={form.riskType} onChange={(e) => setForm({ ...form, riskType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="INHERENT">Inherent</option>
              <option value="KPMR">KPMR</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Aggregation Method</label>
            <select value={form.aggregationMethod} onChange={(e) => setForm({ ...form, aggregationMethod: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="SUM">SUM</option>
              <option value="AVERAGE">AVERAGE</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Petunjuk Pengisian</label>
            <textarea value={form.petunjukPengisian} onChange={(e) => setForm({ ...form, petunjukPengisian: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showPic} onClose={() => setShowPic(false)} title={`PIC Assignment - ${selected?.name || ""}`}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Assignment Mode</label>
            <div className="space-y-2">
              {[
                { value: "ALL_LJK", label: "All LJK" },
                { value: "COMPANY_TYPE", label: "By Company Type" },
                { value: "INDIVIDUAL_LJK", label: "Individual LJK" },
              ].map((mode) => (
                <label key={mode.value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="assignmentMode"
                    value={mode.value}
                    checked={picForm.assignmentMode === mode.value}
                    onChange={() => setPicForm({ assignmentMode: mode.value })}
                    className="text-blue-600"
                  />
                  {mode.label}
                </label>
              ))}
            </div>
          </div>
          {picForm.assignmentMode === "COMPANY_TYPE" && (
            <div>
              <label className="block text-sm font-medium mb-1">Company Type</label>
              <select value={picForm.companyType || ""} onChange={(e) => setPicForm({ ...picForm, companyType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                <option value="">Select type...</option>
                <option value="BANK">Bank</option>
                <option value="INSURANCE">Insurance</option>
                <option value="MULTIFINANCE">Multifinance</option>
                <option value="SECURITIES">Securities</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowPic(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSavePic} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
