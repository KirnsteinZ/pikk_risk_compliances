"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { RISK_TYPES } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import { RefreshCw } from "lucide-react";

interface ConsolidatedRow {
  id: string;
  sandiCode: string;
  sandiName: string;
  riskType: string;
  period: string;
  consolidatedValue: number;
  aggregationMethod: string;
  totalCompanies: number;
  publishedCompanies: number;
  companyData: { companyName: string; value: number; keterangan?: string }[];
}

export default function ConsolidatedPage() {
  const [data, setData] = useState<ConsolidatedRow[]>([]);
  const [selectedRisk, setSelectedRisk] = useState("KREDIT");
  const [period, setPeriod] = useState("2025-12");
  const [generating, setGenerating] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [detailRow, setDetailRow] = useState<ConsolidatedRow | null>(null);

  const load = useCallback(async () => {
    const res = await api.get<ConsolidatedRow[]>(`/worksheet/consolidated?riskType=${selectedRisk}&period=${period}`);
    if (res.data) setData(res.data);
  }, [selectedRisk, period]);

  useEffect(() => { load(); }, [load]);

  const handleGenerate = async () => {
    setGenerating(true);
    await api.post("/worksheet/consolidated/generate", { riskType: selectedRisk, period });
    await load();
    setGenerating(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Worksheet - Consolidated</h2>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw size={16} className={generating ? "animate-spin" : ""} /> Generate
        </button>
      </div>

      <div className="flex gap-4 mb-4">
        <select value={selectedRisk} onChange={(e) => setSelectedRisk(e.target.value)} className="px-3 py-2 border rounded-lg">
          {RISK_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <input type="text" value={period} onChange={(e) => setPeriod(e.target.value)} className="px-3 py-2 border rounded-lg" placeholder="Period" />
      </div>

      {data.length === 0 ? (
        <div className="bg-white rounded-lg border p-8 text-center text-gray-500">
          No consolidated data. Click Generate to consolidate data sources.
        </div>
      ) : (
        <div className="bg-white rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Sandi Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Sandi Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Consolidated Value</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Method</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Companies</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">PIC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map((row) => (
                  <tr key={row.id} onClick={() => { setDetailRow(row); setShowDetail(true); }} className="cursor-pointer hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{row.sandiCode}</td>
                    <td className="px-4 py-3 text-sm">{row.sandiName}</td>
                    <td className="px-4 py-3 text-sm font-mono">{row.consolidatedValue?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm">{row.aggregationMethod}</td>
                    <td className="px-4 py-3 text-sm">{row.publishedCompanies}/{row.totalCompanies}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${row.publishedCompanies === row.totalCompanies ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                        {row.publishedCompanies === row.totalCompanies ? "Success" : "In Progress"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title={`${detailRow?.sandiCode} - ${detailRow?.sandiName}`} size="lg">
        {detailRow?.companyData && (
          <div>
            <div className="mb-4 text-sm text-gray-500">
              Aggregation: {detailRow.aggregationMethod} | Consolidated: {detailRow.consolidatedValue?.toFixed(2)}
            </div>
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Company</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Value</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {detailRow.companyData.map((cd, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">{cd.companyName}</td>
                    <td className="px-3 py-2 font-mono">{cd.value?.toFixed(2)}</td>
                    <td className="px-3 py-2">{cd.keterangan || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
