"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Report, RISK_TYPES } from "@/lib/types";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { Eye, Plus, FileDown } from "lucide-react";

interface ReportDetail extends Report {
  riskSummary?: {
    riskType: string;
    averageInherentScore: number;
    averageInherentRating: number;
    averageKpmrScore: number;
    averageKpmrRating: number;
    averageCompositeScore: number;
    averageCompositeRating: number;
    totalCompanies: number;
    publishedCompanies: number;
  }[];
}

export default function ReportPage() {
  const [items, setItems] = useState<Report[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [selected, setSelected] = useState<ReportDetail | null>(null);
  const [generateForm, setGenerateForm] = useState({ riskProfileId: "" });

  const load = useCallback(async () => {
    const res = await api.get<Report[]>("/report");
    if (res.data) setItems(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const viewDetail = async (item: Report) => {
    const res = await api.get<ReportDetail>(`/report/${item.id}`);
    if (res.data) {
      setSelected(res.data);
      setShowDetail(true);
    }
  };

  const handleGenerate = async () => {
    await api.post("/report/generate", { riskProfileId: generateForm.riskProfileId });
    setShowGenerate(false);
    load();
  };

  const ratingColor = (rating?: number) => {
    if (!rating) return "";
    if (rating <= 2) return "text-green-600 font-bold";
    if (rating <= 3) return "text-yellow-600 font-bold";
    return "text-red-600 font-bold";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Report - Profil Risiko Terintegrasi</h2>
        <button
          onClick={() => setShowGenerate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Generate Report
        </button>
      </div>

      <DataTable
        columns={[
          { key: "period", label: "Period" },
          { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
          { key: "generatedAt", label: "Generated At", render: (i) => new Date(i.generatedAt).toLocaleDateString() },
        ]}
        data={items}
        actions={(i) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => viewDetail(i)} className="p-1 text-gray-600 hover:text-gray-800"><Eye size={16} /></button>
            <button className="p-1 text-green-600 hover:text-green-800" title="Export"><FileDown size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Report">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Risk Profile ID</label>
            <input
              value={generateForm.riskProfileId}
              onChange={(e) => setGenerateForm({ riskProfileId: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="Enter risk profile ID"
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={() => setShowGenerate(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleGenerate} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Generate</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title={`Report - ${selected?.period}`} size="xl">
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <StatusBadge status={selected.status} />
              <span className="text-sm text-gray-500">Generated: {new Date(selected.generatedAt).toLocaleString()}</span>
            </div>

            {selected.riskSummary && selected.riskSummary.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Risk Type</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Inherent Score</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Inherent Rating</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">KPMR Score</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">KPMR Rating</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Composite Score</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Composite Rating</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Companies</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selected.riskSummary.map((rs) => (
                      <tr key={rs.riskType}>
                        <td className="px-3 py-2 font-medium">{RISK_TYPES.find((r) => r.value === rs.riskType)?.label}</td>
                        <td className="px-3 py-2 text-center font-mono">{rs.averageInherentScore?.toFixed(2)}</td>
                        <td className={`px-3 py-2 text-center ${ratingColor(rs.averageInherentRating)}`}>{rs.averageInherentRating}</td>
                        <td className="px-3 py-2 text-center font-mono">{rs.averageKpmrScore?.toFixed(2)}</td>
                        <td className={`px-3 py-2 text-center ${ratingColor(rs.averageKpmrRating)}`}>{rs.averageKpmrRating}</td>
                        <td className="px-3 py-2 text-center font-mono">{rs.averageCompositeScore?.toFixed(2)}</td>
                        <td className={`px-3 py-2 text-center ${ratingColor(rs.averageCompositeRating)}`}>{rs.averageCompositeRating}</td>
                        <td className="px-3 py-2 text-center">{rs.publishedCompanies}/{rs.totalCompanies}</td>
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
