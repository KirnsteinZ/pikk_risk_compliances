"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { Eye } from "lucide-react";

interface WorkflowDefinition {
  id: string;
  name: string;
  entityType: string;
  isActive: boolean;
  stages: WorkflowStage[];
}

interface WorkflowStage {
  id: string;
  stageOrder: number;
  stageName: string;
  requiredRole: string;
  action: string;
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [selected, setSelected] = useState<WorkflowDefinition | null>(null);

  const load = useCallback(async () => {
    const res = await api.get<WorkflowDefinition[]>("/approval/workflows");
    if (res.data) setWorkflows(res.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const viewDetail = async (item: WorkflowDefinition) => {
    const res = await api.get<WorkflowDefinition>(`/approval/workflows/${item.id}`);
    if (res.data) {
      setSelected(res.data);
      setShowDetail(true);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Configuration - Approval Workflows</h2>
      </div>

      <DataTable
        columns={[
          { key: "name", label: "Name" },
          { key: "entityType", label: "Entity Type" },
          { key: "stages", label: "Stages", render: (w) => `${w.stages?.length || 0} stages` },
          { key: "isActive", label: "Status", render: (w) => (
            <span className={`px-2 py-0.5 rounded-full text-xs ${w.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {w.isActive ? "Active" : "Inactive"}
            </span>
          )},
        ]}
        data={workflows}
        actions={(w) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => viewDetail(w)} className="p-1 text-gray-600 hover:text-gray-800"><Eye size={16} /></button>
          </div>
        )}
      />

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title={`Workflow: ${selected?.name}`} size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Entity Type:</span> <span className="font-medium">{selected.entityType}</span></div>
              <div><span className="text-gray-500">Active:</span> <span className="font-medium">{selected.isActive ? "Yes" : "No"}</span></div>
            </div>

            <h4 className="font-semibold">Stages</h4>
            {selected.stages && selected.stages.length > 0 ? (
              <div className="space-y-2">
                {selected.stages.map((stage, idx) => (
                  <div key={stage.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{stage.stageName}</div>
                      <div className="text-sm text-gray-500">Role: {stage.requiredRole} | Action: {stage.action}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No stages defined</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
