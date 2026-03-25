// frontend/src/pages/toolkit/ModuleCreatePage.tsx
import { Link, useNavigate } from "react-router-dom";

import ModuleForm from "../../components/toolkit/ModuleForm";
import { createModule } from "../../api/toolkit.api";
import { useToast } from "../../providers/ToastProvider";
import type { ToolkitModule, ToolkitModuleInput } from "../../types/toolkit";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function ModuleCreatePage() {
  useDocumentTitle("Create Toolkit Module");
  const navigate = useNavigate();
  const { push } = useToast();

  const handleSubmit = async (
    payload: ToolkitModuleInput
  ): Promise<ToolkitModule> => {
    const created = await createModule(payload);
    return created;
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>Create Module</h2>
        <Link className="btn" to="/toolkit">
          Cancel
        </Link>
      </div>

      <div className="card">
        <ModuleForm
          onSubmit={handleSubmit}
          onSuccess={(module) => {
            push({ kind: "success", message: "Module created" });
            navigate(module?._id ? `/toolkit/${module._id}` : "/toolkit");
          }}
        />
      </div>
    </section>
  );
}
