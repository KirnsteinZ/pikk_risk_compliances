"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Company } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [form, setForm] = useState({ code: "", name: "", companyType: "BANK" });

  const load = useCallback(async () => {
    const res = await api.get<Company[]>("/parameter/companies");
    if (res.data) setCompanies(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (editing) {
      await api.put(`/parameter/companies/${editing.id}`, form);
    } else {
      await api.post("/parameter/companies", form);
    }
    setShowModal(false);
    setEditing(null);
    setForm({ code: "", name: "", companyType: "BANK" });
    load();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this company?")) {
      await api.delete(`/parameter/companies/${id}`);
      load();
    }
  };

  const openEdit = (c: Company) => {
    setEditing(c);
    setForm({ code: c.code, name: c.name, companyType: c.companyType });
    setShowModal(true);
  };

  const companyTypes = [
    "BANK", "INSURANCE", "MULTIFINANCE", "SECURITIES",
    "ASSET_MANAGEMENT", "INSURANCE_INTL", "VENTURE_CAPITAL", "PENSION_FUND",
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Parameter - Companies</h2>
        <button
          onClick={() => { setEditing(null); setForm({ code: "", name: "", companyType: "BANK" }); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Company
        </button>
      </div>

      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "companyType", label: "Type" },
          { key: "isActive", label: "Status", render: (c) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${c.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {c.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={companies}
        actions={(c) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => openEdit(c)} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
            <button onClick={() => handleDelete(c.id)} className="p-1 text-red-600 hover:text-red-800"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? "Edit Company" : "Add Company"}>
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
            <label className="block text-sm font-medium mb-1">Company Type</label>
            <select value={form.companyType} onChange={(e) => setForm({ ...form, companyType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              {companyTypes.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
