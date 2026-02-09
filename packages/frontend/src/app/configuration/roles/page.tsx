"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Role } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil } from "lucide-react";

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: "", code: "", description: "" });

  const load = useCallback(async () => {
    const res = await api.get<Role[]>("/config/roles");
    if (res.data) setRoles(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/config/roles/${selected.id}`, form);
    } else {
      await api.post("/config/roles", form);
    }
    setShowForm(false);
    setSelected(null);
    setForm({ name: "", code: "", description: "" });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Configuration - Roles</h2>
        <button
          onClick={() => { setSelected(null); setForm({ name: "", code: "", description: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Role
        </button>
      </div>

      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "description", label: "Description" },
          { key: "isActive", label: "Status", render: (r) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${r.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {r.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={roles}
        actions={(r) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => { setSelected(r); setForm({ name: r.name, code: r.code, description: r.description || "" }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit Role" : "Add Role"}>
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
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} />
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
