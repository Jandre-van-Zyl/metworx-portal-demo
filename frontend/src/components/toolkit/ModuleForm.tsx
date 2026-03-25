// frontend/src/components/toolkit/ModuleForm.tsx
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";

import { saveModule, updateModule } from "../../api/toolkit.api";
import { listCategories } from "../../api/categories.api";
import { listSites } from "../../api/sites.api";
import { useToast } from "../../providers/ToastProvider";

import type {
  ToolkitModule,
  ToolkitModuleInput,
  ToolkitType,
} from "../../types/toolkit";
import type { Category } from "../../types/common";
import type { Site } from "../../types/sites";

type Props = {
  initial?: ToolkitModule | null;
  onSuccess?: (module: ToolkitModule) => void;
  onSubmit?: (
    payload: ToolkitModuleInput,
    context: { initial?: ToolkitModule | null }
  ) => Promise<ToolkitModule>;
};

type FormValues = {
  code: string;
  name: string;
  description: string;
  type: ToolkitType | "";
  categoryId: string;
  siteId: string;
  keywords: string;
};

const TYPE_OPTIONS: ToolkitType[] = ["Active", "Archive"];

export default function ModuleForm({ initial, onSuccess, onSubmit }: Props) {
  const { push } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: buildDefaults(initial ?? undefined),
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [sites, setSites] = useState<Site[]>([]);

  useEffect(() => {
    reset(buildDefaults(initial ?? undefined));
  }, [initial, reset]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [categoriesRes, sitesRes] = await Promise.all([
          listCategories({ type: "toolkit", pageSize: 200 }).catch(() => ({
            data: [],
          })),
          listSites({ active: true, limit: 200 }).catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        setCategories(categoriesRes?.data ?? []);
        setSites(sitesRes?.data ?? []);
      } catch (err) {
        console.warn("Failed to load category/site options", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmitHandler = handleSubmit(async (values) => {
    const payload: ToolkitModuleInput = toPayload(values);

    try {
      const result = await (onSubmit
        ? onSubmit(payload, { initial: initial ?? null })
        : initial?._id
        ? updateModule(initial._id, payload)
        : saveModule(payload));

      push({
        kind: "success",
        message: initial?._id ? "Module updated" : "Module created",
      });
      onSuccess?.(result);
    } catch (err) {
      console.error(err);
      const message =
        (err as any)?.response?.data?.message ??
        (err as Error)?.message ??
        "Failed to save module";
      push({ kind: "error", message });
    }
  });

  const categoryOptions = useMemo(() => categories ?? [], [categories]);
  const siteOptions = useMemo(() => sites ?? [], [sites]);

  return (
    <form
      onSubmit={onSubmitHandler}
      style={{
        display: "grid",
        gap: 14,
        maxWidth: 720,
      }}
    >
      <Field label="Module Code" error={errors.code?.message}>
        <input
          className="input"
          placeholder="e.g. TK-001"
          {...register("code", { required: "Code is required" })}
        />
      </Field>

      <Field label="Module Name" error={errors.name?.message}>
        <input
          className="input"
          placeholder="Enter module name"
          {...register("name", { required: "Name is required" })}
        />
      </Field>

      <Field label="Description">
        <textarea
          className="input"
          rows={3}
          placeholder="Describe what this module covers"
          {...register("description")}
        />
      </Field>

      <Field label="Type" error={errors.type?.message}>
        <select
          className="input"
          {...register("type", { required: "Type is required" })}
        >
          <option value="">Select type</option>
          {TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Category" error={errors.categoryId?.message}>
        <select
          className="input"
          {...register("categoryId", { required: "Category is required" })}
        >
          <option value="">Select Category</option>
          {categoryOptions.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Site" error={errors.siteId?.message}>
        <select
          className="input"
          {...register("siteId", { required: "Site is required" })}
        >
          <option value="">Select Site</option>
          {siteOptions.map((site) => (
            <option key={site._id} value={site._id}>
              {site.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Keywords (comma separated)">
        <input
          className="input"
          placeholder="E.g., safety, maintenance, inspection"
          {...register("keywords")}
        />
      </Field>

      <div style={{ marginTop: 12 }}>
        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Module"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <label style={{ fontWeight: 600 }}>{label}</label>
      {children}
      {error && <span style={{ color: "#b00020", fontSize: 12 }}>{error}</span>}
    </div>
  );
}

function buildDefaults(module?: ToolkitModule): FormValues {
  return {
    code: module?.code ?? "",
    name: module?.name ?? "",
    description: module?.description ?? "",
    type: (module?.type as ToolkitType) ?? "Active",
    categoryId:
      module?.documentCategoryId ??
      (module as any)?.categoryId ??
      (module as any)?.documentCategory ??
      (module as any)?.category ??
      "",
    siteId:
      module?.siteId ??
      (module as any)?.siteId ??
      (module as any)?.site ??
      "",
    keywords: Array.isArray(module?.keywords)
      ? module.keywords.join(", ")
      : typeof (module as any)?.keywords === "string"
      ? (module as any).keywords
      : "",
  };
}

function toPayload(values: FormValues): ToolkitModuleInput {
  const keywordsArray = values.keywords
    ? values.keywords
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean)
    : undefined;

  return {
    code: values.code.trim(),
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    type: (values.type || "Active") as ToolkitType,
    documentCategoryId: values.categoryId || undefined,
    siteId: values.siteId || undefined,
    keywords: keywordsArray,
  };
}
