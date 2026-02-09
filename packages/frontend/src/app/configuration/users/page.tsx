"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { User } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Plus, Pencil } from "lucide-react";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<User | null>(null);
  const [form, setForm] = useState({ username: "", email: "", fullName: "", password: "" });

  const load = useCallback(async () => {
    const res = await api.get<User[]>("/config/users");
    if (res.data) setUsers(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (selected) {
      await api.put(`/config/users/${selected.id}`, form);
    } else {
      await api.post("/config/users", form);
    }
    setShowForm(false);
    setSelected(null);
    setForm({ username: "", email: "", fullName: "", password: "" });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Configuration - Users</h2>
        <button
          onClick={() => { setSelected(null); setForm({ username: "", email: "", fullName: "", password: "" }); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      <DataTable
        columns={[
          { key: "username", label: "Username" },
          { key: "fullName", label: "Full Name" },
          { key: "email", label: "Email" },
          { key: "companyRoles", label: "Companies", render: (u) => u.companyRoles?.length || 0 },
        ]}
        data={users}
        actions={(u) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => { setSelected(u); setForm({ username: u.username, email: u.email, fullName: u.fullName, password: "" }); setShowForm(true); }} className="p-1 text-blue-600 hover:text-blue-800"><Pencil size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={selected ? "Edit User" : "Add User"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{selected ? "New Password (leave blank to keep)" : "Password"}</label>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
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
