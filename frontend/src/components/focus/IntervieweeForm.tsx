// frontend/src/components/focus/IntervieweeForm.tsx
import { FormEvent, useEffect, useMemo, useState } from "react";
import SelectSite from "../common/SelectSite";
import { listSites } from "../../api/sites.api";
import { useToast } from "../../providers/ToastProvider";
import type {
  BehaviourTag,
  CreateIntervieweeInput,
  EducationItem,
  EmploymentHistoryItem,
  FamilyMember,
  Interviewee,
  PhysicalCharacteristics,
  UpdateIntervieweeInput,
} from "../../types/focus";
import type { Site } from "../../types/sites";

// Internal shape for the family row UI (maps to FamilyMember on submit)
interface FamilyChild {
  name: string;
  birthYear?: number;
  notes?: string;
}

// Internal state for interview section
interface InterviewMeta {
  interviewedDate: string;
  interviewedBy: string;
}

// Internal physical state (descriptors mapped to backend strings on submit)
interface PhysicalState {
  height: string;
  build: string;
  distinguishingFeatures: string;
}

const behaviourOptions: BehaviourTag[] = [
  "quiet",
  "outspoken",
  "engaged",
  "disengaged",
  "collaborative",
  "independent",
  "punctual",
  "late",
  "detail_oriented",
  "big_picture",
];

interface Props {
  initial?: Interviewee | null;
  submitLabel?: string;
  loading?: boolean;
  onSubmit: (
    payload: CreateIntervieweeInput | UpdateIntervieweeInput
  ) => void | Promise<void>;
}

export default function IntervieweeForm({
  initial,
  submitLabel = "Save",
  loading = false,
  onSubmit,
}: Props) {
  const { push } = useToast();

  // Personal details
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [lastName, setLastName] = useState(initial?.lastName ?? "");
  const [preferredName, setPreferredName] = useState(initial?.preferredName ?? "");
  const [initials, setInitials] = useState(initial?.initials ?? "");
  const [language, setLanguage] = useState(initial?.language ?? "");
  const [jobDescription, setJobDescription] = useState(
    initial?.jobDescription ?? ""
  );
  const [employmentDate, setEmploymentDate] = useState(
    initial?.employmentDate?.slice(0, 10) ?? ""
  );
  const [email, setEmail] = useState(initial?.email ?? "");
  const [mobile, setMobile] = useState(initial?.mobile ?? "");

  // Site
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState(
    typeof initial?.site === "string"
      ? initial.site
      : (initial?.site as any)?._id?.toString() ?? ""
  );

  // Family — stored as simple child rows internally, mapped to FamilyMember on submit
  const [children, setChildren] = useState<FamilyChild[]>(
    initial?.familyMembers
      ?.filter((m) => m.relationship === "Child")
      .map((m) => ({ name: m.name, birthYear: m.age, notes: m.occupation })) ?? []
  );

  // Education
  const [education, setEducation] = useState<EducationItem[]>(
    initial?.education ?? []
  );

  // Physical characteristics — flat strings internally, mapped on submit
  const [physical, setPhysical] = useState<PhysicalState>({
    height: initial?.physicalCharacteristics?.height ?? "",
    build: initial?.physicalCharacteristics?.build ?? "",
    distinguishingFeatures:
      initial?.physicalCharacteristics?.distinguishingFeatures?.join(", ") ?? "",
  });

  // Arrays of strings
  const [facts, setFacts] = useState<string[]>(initial?.facts ?? []);
  const [behaviours, setBehaviours] = useState<BehaviourTag[]>(
    (initial?.behaviors ?? []) as BehaviourTag[]
  );
  const [passions, setPassions] = useState<string[]>(initial?.passions ?? []);

  // Employment history
  const [history, setHistory] = useState<EmploymentHistoryItem[]>(
    initial?.employmentHistory ?? []
  );

  // Interview meta
  const [interview, setInterview] = useState<InterviewMeta>({
    interviewedDate: initial?.interviewedDate?.slice(0, 10) ?? "",
    interviewedBy:
      typeof initial?.interviewedBy === "string"
        ? initial.interviewedBy
        : (initial?.interviewedBy as any)?._id?.toString() ?? "",
  });

  const [factInput, setFactInput] = useState("");
  const [passionInput, setPassionInput] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await listSites({ active: true, limit: 200 });
        if (!cancelled) setSites(res.data ?? []);
      } catch (err) {
        console.warn("Failed to load sites", err);
        if (!cancelled) push({ kind: "error", message: "Failed to load sites" });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [push]);

  const cleanedPhysical = useMemo<PhysicalCharacteristics | undefined>(() => {
    const features = physical.distinguishingFeatures
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const next: PhysicalCharacteristics = {
      height: physical.height || undefined,
      build: physical.build || undefined,
      distinguishingFeatures: features.length ? features : undefined,
    };
    return next.height || next.build || next.distinguishingFeatures?.length
      ? next
      : undefined;
  }, [physical]);

  const addChild = () =>
    setChildren((prev) => [...prev, { name: "", birthYear: undefined, notes: "" }]);
  const updateChild = (idx: number, patch: Partial<FamilyChild>) =>
    setChildren((prev) => prev.map((child, i) => (i === idx ? { ...child, ...patch } : child)));
  const removeChild = (idx: number) =>
    setChildren((prev) => prev.filter((_, i) => i !== idx));

  const addEducation = () =>
    setEducation((prev) => [...prev, { qualification: "", institution: "" }]);
  const updateEducation = (idx: number, patch: Partial<EducationItem>) =>
    setEducation((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  const removeEducation = (idx: number) =>
    setEducation((prev) => prev.filter((_, i) => i !== idx));

  const addHistory = () =>
    setHistory((prev) => [
      ...prev,
      { employer: "", position: "", startDate: "", endDate: "", description: "" },
    ]);
  const updateHistory = (idx: number, patch: Partial<EmploymentHistoryItem>) =>
    setHistory((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  const removeHistory = (idx: number) =>
    setHistory((prev) => prev.filter((_, i) => i !== idx));

  const toggleBehaviour = (behaviour: BehaviourTag) =>
    setBehaviours((prev) =>
      prev.includes(behaviour)
        ? prev.filter((item) => item !== behaviour)
        : [...prev, behaviour]
    );

  const addFact = () => {
    const value = factInput.trim();
    if (!value) return;
    setFacts((prev) => [...prev, value]);
    setFactInput("");
  };
  const removeFact = (idx: number) =>
    setFacts((prev) => prev.filter((_, index) => index !== idx));

  const addPassion = () => {
    const value = passionInput.trim();
    if (!value) return;
    setPassions((prev) => [...prev, value]);
    setPassionInput("");
  };
  const removePassion = (idx: number) =>
    setPassions((prev) => prev.filter((_, index) => index !== idx));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedSite = siteId.trim();
    const interviewedDate = interview.interviewedDate?.trim();
    const interviewedBy = interview.interviewedBy?.trim();

    if (!trimmedFirst || !trimmedLast || !trimmedSite) {
      push({ kind: "error", message: "First name, last name, and site are required." });
      return;
    }

    if (!interviewedDate || !interviewedBy) {
      push({ kind: "error", message: "Interviewed date and interviewer are required." });
      return;
    }

    // Map internal children to FamilyMember objects
    const familyMembers: FamilyMember[] = children
      .filter((child) => child.name.trim())
      .map((child) => ({
        relationship: "Child" as const,
        name: child.name.trim(),
        age: child.birthYear,
        occupation: child.notes?.trim() || undefined,
      }));

    const payload: CreateIntervieweeInput | UpdateIntervieweeInput = {
      firstName: trimmedFirst,
      lastName: trimmedLast,
      site: trimmedSite,
      preferredName: preferredName.trim() || trimmedFirst,
      initials: initials.trim() || undefined,
      language: language.trim() || undefined,
      jobDescription: jobDescription.trim() || "—",
      employmentDate: employmentDate || undefined,
      email: email.trim() || undefined,
      mobile: mobile.trim() || undefined,
      familyMembers: familyMembers.length ? familyMembers : undefined,
      education: education
        .map((item) => ({
          qualification: item.qualification.trim(),
          institution: item.institution?.trim() || "",
          yearCompleted: item.yearCompleted,
        }))
        .filter((item) => item.qualification),
      physicalCharacteristics: cleanedPhysical,
      facts: facts.map((fact) => fact.trim()).filter(Boolean),
      behaviors: behaviours,
      passions: passions.map((passion) => passion.trim()).filter(Boolean),
      employmentHistory: history
        .map((item) => ({
          employer: item.employer.trim(),
          position: item.position?.trim() || "",
          startDate: item.startDate || undefined,
          endDate: item.endDate || undefined,
          description: item.description?.trim() || undefined,
        }))
        .filter((item) => item.employer),
      interviewedDate,
      interviewedBy,
      createdBy: interviewedBy,
    };

    try {
      await Promise.resolve(onSubmit(payload));
    } catch (err) {
      console.error(err);
      const message =
        (err as any)?.response?.data?.message ||
        (err as Error)?.message ||
        "Failed to save interviewee";
      push({ kind: "error", message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card" style={{ display: "grid", gap: 16 }}>
      <h2 style={{ marginTop: 0 }}>
        {initial ? "Edit Interviewee" : "Create Interviewee"}
      </h2>

      {/* Personal Info */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Personal Info</h3>
        <div className="grid-2">
          <label>
            <div>First Name *</div>
            <input
              className="input"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
              disabled={loading}
            />
          </label>
          <label>
            <div>Last Name *</div>
            <input
              className="input"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
              disabled={loading}
            />
          </label>
        </div>
        <div className="grid-3">
          <label>
            <div>Preferred Name</div>
            <input
              className="input"
              value={preferredName}
              onChange={(event) => setPreferredName(event.target.value)}
              disabled={loading}
            />
          </label>
          <label>
            <div>Initials</div>
            <input
              className="input"
              value={initials}
              onChange={(event) => setInitials(event.target.value)}
              disabled={loading}
            />
          </label>
          <label>
            <div>Language</div>
            <input
              className="input"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              disabled={loading}
            />
          </label>
        </div>
        <div className="grid-2">
          <label>
            <div>Job Description</div>
            <input
              className="input"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              disabled={loading}
            />
          </label>
          <label>
            <div>Employment Date</div>
            <input
              className="input"
              type="date"
              value={employmentDate}
              onChange={(event) => setEmploymentDate(event.target.value)}
              disabled={loading}
            />
          </label>
        </div>
        <div className="grid-2">
          <label>
            <div>Email</div>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
            />
          </label>
          <label>
            <div>Mobile</div>
            <input
              className="input"
              value={mobile}
              onChange={(event) => setMobile(event.target.value)}
              disabled={loading}
            />
          </label>
        </div>
      </section>

      {/* Site */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Site *</h3>
        <SelectSite
          value={siteId}
          onChange={(value) => setSiteId(value ?? "")}
          options={sites}
          placeholder={sites.length ? "Select a site" : "Loading sites..."}
          disabled={loading || !sites.length}
        />
      </section>

      {/* Family & Children */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Family & Children</h3>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>Children</strong>
            <button type="button" className="btn" onClick={addChild} disabled={loading}>
              Add Child
            </button>
          </div>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {children.map((child, index) => (
              <div key={index} className="card" style={{ padding: 12 }}>
                <div className="grid-3">
                  <label>
                    <div>Name</div>
                    <input
                      className="input"
                      value={child.name}
                      onChange={(event) => updateChild(index, { name: event.target.value })}
                      disabled={loading}
                    />
                  </label>
                  <label>
                    <div>Birth Year</div>
                    <input
                      className="input"
                      type="number"
                      value={child.birthYear ?? ""}
                      onChange={(event) =>
                        updateChild(index, {
                          birthYear: event.target.value ? Number(event.target.value) : undefined,
                        })
                      }
                      disabled={loading}
                    />
                  </label>
                  <label>
                    <div>Notes</div>
                    <input
                      className="input"
                      value={child.notes ?? ""}
                      onChange={(event) => updateChild(index, { notes: event.target.value })}
                      disabled={loading}
                    />
                  </label>
                </div>
                <div style={{ textAlign: "right" }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: "#293241" }}
                    onClick={() => removeChild(index)}
                    disabled={loading}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Education & Qualifications */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Education & Qualifications</h3>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={addEducation} disabled={loading}>
            Add Education
          </button>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {education.map((item, index) => (
            <div key={index} className="card" style={{ padding: 12 }}>
              <div className="grid-3">
                <label>
                  <div>Qualification</div>
                  <input
                    className="input"
                    value={item.qualification}
                    onChange={(event) =>
                      updateEducation(index, { qualification: event.target.value })
                    }
                    disabled={loading}
                  />
                </label>
                <label>
                  <div>Institution</div>
                  <input
                    className="input"
                    value={item.institution ?? ""}
                    onChange={(event) =>
                      updateEducation(index, { institution: event.target.value })
                    }
                    disabled={loading}
                  />
                </label>
                <label>
                  <div>Year Completed</div>
                  <input
                    className="input"
                    type="number"
                    value={item.yearCompleted ?? ""}
                    onChange={(event) =>
                      updateEducation(index, {
                        yearCompleted: event.target.value
                          ? Number(event.target.value)
                          : undefined,
                      })
                    }
                    disabled={loading}
                  />
                </label>
              </div>
              <div style={{ textAlign: "right" }}>
                <button
                  type="button"
                  className="btn"
                  style={{ background: "#293241" }}
                  onClick={() => removeEducation(index)}
                  disabled={loading}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Physical Characteristics */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Physical Characteristics</h3>
        <div className="grid-3">
          <label>
            <div>Height</div>
            <select
              className="input"
              value={physical.height}
              onChange={(event) =>
                setPhysical((prev) => ({ ...prev, height: event.target.value }))
              }
              disabled={loading}
            >
              <option value="">—</option>
              <option value="short">Short</option>
              <option value="average">Average</option>
              <option value="tall">Tall</option>
            </select>
          </label>
          <label>
            <div>Build</div>
            <select
              className="input"
              value={physical.build}
              onChange={(event) =>
                setPhysical((prev) => ({ ...prev, build: event.target.value }))
              }
              disabled={loading}
            >
              <option value="">—</option>
              <option value="slim">Slim</option>
              <option value="average">Average</option>
              <option value="stocky">Stocky</option>
            </select>
          </label>
          <label>
            <div>Distinguishing Features</div>
            <input
              className="input"
              placeholder="comma-separated"
              value={physical.distinguishingFeatures}
              onChange={(event) =>
                setPhysical((prev) => ({
                  ...prev,
                  distinguishingFeatures: event.target.value,
                }))
              }
              disabled={loading}
            />
          </label>
        </div>
      </section>

      {/* Interesting Facts */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Interesting Facts</h3>
        <div className="grid-row">
          <input
            className="input"
            placeholder="Add a fact and press Add"
            value={factInput}
            onChange={(event) => setFactInput(event.target.value)}
            disabled={loading}
          />
          <button type="button" className="btn" onClick={addFact} disabled={loading}>
            Add
          </button>
        </div>
        {!!facts.length && (
          <ul className="chip-list">
            {facts.map((fact, index) => (
              <li key={index} className="chip">
                {fact}
                <button
                  type="button"
                  onClick={() => removeFact(index)}
                  aria-label="Remove fact"
                  disabled={loading}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Observed Behaviours */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Observed Behaviours</h3>
        <div className="chip-grid">
          {behaviourOptions.map((behaviour) => (
            <label
              key={behaviour}
              className={`chip ${behaviours.includes(behaviour) ? "chip--active" : ""}`}
            >
              <input
                type="checkbox"
                checked={behaviours.includes(behaviour)}
                onChange={() => toggleBehaviour(behaviour)}
                style={{ display: "none" }}
                disabled={loading}
              />
              {behaviour.replaceAll("_", " ")}
            </label>
          ))}
        </div>
      </section>

      {/* Passions */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Passions</h3>
        <div className="grid-row">
          <input
            className="input"
            placeholder="Add a passion and press Add"
            value={passionInput}
            onChange={(event) => setPassionInput(event.target.value)}
            disabled={loading}
          />
          <button type="button" className="btn" onClick={addPassion} disabled={loading}>
            Add
          </button>
        </div>
        {!!passions.length && (
          <ul className="chip-list">
            {passions.map((passion, index) => (
              <li key={index} className="chip">
                {passion}
                <button
                  type="button"
                  onClick={() => removePassion(index)}
                  aria-label="Remove passion"
                  disabled={loading}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Employment History */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Employment History</h3>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={addHistory} disabled={loading}>
            Add Role
          </button>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {history.map((role, index) => (
            <div key={index} className="card" style={{ padding: 12 }}>
              <div className="grid-3">
                <label>
                  <div>Employer</div>
                  <input
                    className="input"
                    value={role.employer}
                    onChange={(event) => updateHistory(index, { employer: event.target.value })}
                    disabled={loading}
                  />
                </label>
                <label>
                  <div>Role / Position</div>
                  <input
                    className="input"
                    value={role.position ?? ""}
                    onChange={(event) => updateHistory(index, { position: event.target.value })}
                    disabled={loading}
                  />
                </label>
                <label>
                  <div>Start Date</div>
                  <input
                    className="input"
                    type="date"
                    value={role.startDate?.slice(0, 10) ?? ""}
                    onChange={(event) => updateHistory(index, { startDate: event.target.value })}
                    disabled={loading}
                  />
                </label>
              </div>
              <div className="grid-2" style={{ marginTop: 8 }}>
                <label>
                  <div>End Date</div>
                  <input
                    className="input"
                    type="date"
                    value={role.endDate?.slice(0, 10) ?? ""}
                    onChange={(event) => updateHistory(index, { endDate: event.target.value })}
                    disabled={loading}
                  />
                </label>
                <label>
                  <div>Description</div>
                  <input
                    className="input"
                    value={role.description ?? ""}
                    onChange={(event) => updateHistory(index, { description: event.target.value })}
                    disabled={loading}
                  />
                </label>
              </div>
              <div style={{ textAlign: "right" }}>
                <button
                  type="button"
                  className="btn"
                  style={{ background: "#293241" }}
                  onClick={() => removeHistory(index)}
                  disabled={loading}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interview */}
      <section style={{ display: "grid", gap: 12 }}>
        <h3>Interview</h3>
        <div className="grid-2">
          <label>
            <div>Interviewed Date *</div>
            <input
              className="input"
              type="date"
              value={interview.interviewedDate ?? ""}
              onChange={(event) =>
                setInterview((prev) => ({ ...prev, interviewedDate: event.target.value }))
              }
              required
              disabled={loading}
            />
          </label>
          <label>
            <div>Interviewed By *</div>
            <input
              className="input"
              value={interview.interviewedBy ?? ""}
              onChange={(event) =>
                setInterview((prev) => ({ ...prev, interviewedBy: event.target.value }))
              }
              required
              disabled={loading}
            />
          </label>
        </div>
      </section>

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
