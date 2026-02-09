"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { User, CompanyRole } from "@/lib/types";
import { LogOut, Bell, ChevronDown } from "lucide-react";

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeCompany, setActiveCompany] = useState<CompanyRole | null>(null);
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);

  useEffect(() => {
    api.get<User>("/auth/me").then((res) => {
      if (res.success && res.data) {
        setUser(res.data);
        const primary = res.data.companyRoles.find((cr) => cr.isPrimary) || res.data.companyRoles[0];
        setActiveCompany(primary || null);
      } else {
        router.push("/login");
      }
    });
  }, [router]);

  const handleLogout = async () => {
    await api.post("/auth/logout");
    router.push("/login");
  };

  const handleSwitchCompany = async (cr: CompanyRole) => {
    await api.post("/auth/switch-company", { companyId: cr.companyId });
    setActiveCompany(cr);
    setShowCompanyDropdown(false);
    window.location.reload();
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        {activeCompany && user && user.companyRoles.length > 1 && (
          <div className="relative">
            <button
              onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg text-sm hover:bg-gray-100"
            >
              <span className="font-medium">{activeCompany.companyCode}</span>
              <span className="text-gray-500">- {activeCompany.companyName}</span>
              <ChevronDown size={14} />
            </button>
            {showCompanyDropdown && (
              <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-50 min-w-64">
                {user.companyRoles.map((cr) => (
                  <button
                    key={`${cr.companyId}-${cr.roleId}`}
                    onClick={() => handleSwitchCompany(cr)}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                      cr.companyId === activeCompany.companyId ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="font-medium">{cr.companyCode} - {cr.companyName}</div>
                    <div className="text-xs text-gray-500">{cr.roleName}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4">
        <button className="p-2 text-gray-500 hover:text-gray-700 relative">
          <Bell size={20} />
        </button>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{user?.fullName}</span>
          {activeCompany && (
            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
              {activeCompany.roleCode}
            </span>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="p-2 text-gray-500 hover:text-red-600"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
