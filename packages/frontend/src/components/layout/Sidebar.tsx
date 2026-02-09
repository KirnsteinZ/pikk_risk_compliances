"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Settings,
  FileSpreadsheet,
  BarChart3,
  Users,
  Shield,
  Building2,
  ListChecks,
  Database,
  Workflow,
  Scale,
  FileText,
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Parameter",
    icon: Settings,
    children: [
      { label: "Company", href: "/parameter/companies", icon: Building2 },
      { label: "Inheren", href: "/parameter/inheren", icon: ListChecks },
      { label: "KPMR", href: "/parameter/kpmr", icon: Shield },
      { label: "Matrix Profil Risiko", href: "/parameter/matrix", icon: Scale },
      { label: "Sandi Acuan", href: "/parameter/sandi-acuan", icon: Database },
      { label: "Matrix Data Source", href: "/parameter/matrix-data-source", icon: FileText },
    ],
  },
  {
    label: "Worksheet",
    icon: FileSpreadsheet,
    children: [
      { label: "Data Source", href: "/worksheet/data-source", icon: Database },
      { label: "Consolidated", href: "/worksheet/consolidated", icon: FileSpreadsheet },
      { label: "Risk Profile", href: "/worksheet/risk-profile", icon: BarChart3 },
    ],
  },
  { label: "Report", href: "/report", icon: BarChart3 },
  {
    label: "Configuration",
    icon: Settings,
    children: [
      { label: "Users", href: "/configuration/users", icon: Users },
      { label: "Roles", href: "/configuration/roles", icon: Shield },
      { label: "Workflows", href: "/configuration/workflows", icon: Workflow },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 text-white min-h-screen flex flex-col">
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold">FSIS</h1>
        <p className="text-xs text-slate-400">Financial Services Integrated System</p>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        {menuItems.map((item) => {
          if (item.children) {
            return (
              <div key={item.label} className="mb-2">
                <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {item.label}
                </div>
                {item.children.map((child) => {
                  const isActive = pathname === child.href;
                  const Icon = child.icon;
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`flex items-center gap-3 px-6 py-2 text-sm transition-colors ${
                        isActive
                          ? "bg-slate-700 text-white border-r-2 border-blue-400"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      <Icon size={16} />
                      {child.label}
                    </Link>
                  );
                })}
              </div>
            );
          }
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href!}
              className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-slate-700 text-white border-r-2 border-blue-400"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
