"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { FileSpreadsheet, BarChart3, Settings, CheckCircle } from "lucide-react";

interface DashboardStats {
  worksheets: number;
  parameters: number;
  reports: number;
  published: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({ worksheets: 0, parameters: 0, reports: 0, published: 0 });

  useEffect(() => {
    Promise.all([
      api.get<unknown[]>("/worksheet/data-source"),
      api.get<unknown[]>("/parameter/inheren"),
      api.get<unknown[]>("/report"),
    ]).then(([ws, param, report]) => {
      setStats({
        worksheets: Array.isArray(ws.data) ? ws.data.length : 0,
        parameters: Array.isArray(param.data) ? param.data.length : 0,
        reports: Array.isArray(report.data) ? report.data.length : 0,
        published: 0,
      });
    });
  }, []);

  const cards = [
    { label: "Worksheets", value: stats.worksheets, icon: FileSpreadsheet, color: "bg-blue-500" },
    { label: "Parameters", value: stats.parameters, icon: Settings, color: "bg-purple-500" },
    { label: "Reports", value: stats.reports, icon: BarChart3, color: "bg-green-500" },
    { label: "Published", value: stats.published, icon: CheckCircle, color: "bg-emerald-500" },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-lg border p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{card.label}</p>
                  <p className="text-3xl font-bold mt-1">{card.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${card.color}`}>
                  <Icon size={24} className="text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a href="/worksheet/data-source" className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
            <FileSpreadsheet className="text-blue-500 mb-2" size={24} />
            <div className="font-medium">Data Source</div>
            <div className="text-sm text-gray-500">Manage worksheet data sources</div>
          </a>
          <a href="/worksheet/risk-profile" className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
            <BarChart3 className="text-green-500 mb-2" size={24} />
            <div className="font-medium">Risk Profile</div>
            <div className="text-sm text-gray-500">Generate risk profile analysis</div>
          </a>
          <a href="/parameter/inheren" className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
            <Settings className="text-purple-500 mb-2" size={24} />
            <div className="font-medium">Parameters</div>
            <div className="text-sm text-gray-500">Configure risk parameters</div>
          </a>
        </div>
      </div>
    </div>
  );
}
