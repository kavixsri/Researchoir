import { useEffect, useState, cloneElement } from "react";
import {
  UserRound,
  GraduationCap,
  Building2,
  BookOpen,
  CalendarDays,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { supabase } from "../supabase";

const initialForm = {
  full_name: "",
  university: "",
  degree: "",
  department: "",
  academic_year: "",
  bio: "",
};

const inputStyle = {
  width: "100%",
  padding: "13px 14px",
  borderRadius: "10px",
  border: "1px solid var(--line)",
  background: "var(--canvas)",
  color: "var(--ink)",
  fontSize: "14px",
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle = {
  display: "block",
  marginBottom: "9px",
  color: "var(--text)",
  fontSize: "14px",
  fontWeight: 600,
};

const fieldStyle = {
  marginBottom: "22px",
};

function Field({ label, icon: Icon, children }) {
  return (
    <div style={fieldStyle}>
      <label htmlFor={children.props.name} style={labelStyle}>
        {Icon && (
          <Icon size={15} style={{ marginRight: 7, verticalAlign: "middle" }} />
        )}
        {label}
      </label>
      {cloneElement(children, { id: children.props.name })}
    </div>
  );
}

export default function StudentProfile({ userId, onSaved, navigate }) {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadProfile() {
    if (!userId) return;

    setLoading(true);
    setError("");
    setMessage("");

    const { data, error: fetchError } = await supabase
      .from("profiles")
      .select("full_name, university, degree, department, academic_year, bio")
      .eq("id", userId)
      .maybeSingle();

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    if (data) {
      setForm({
        full_name: data.full_name || "",
        university: data.university || "",
        degree: data.degree || "",
        department: data.department || "",
        academic_year: data.academic_year || "",
        bio: data.bio || "",
      });
    }

    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
  }, [userId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.full_name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const profileData = {
      id: userId,
      full_name: form.full_name.trim(),
      university: form.university.trim(),
      degree: form.degree.trim(),
      department: form.department.trim(),
      academic_year: form.academic_year,
      bio: form.bio.trim(),
      updated_at: new Date().toISOString(),
    };

    const { error: saveError } = await supabase
      .from("profiles")
      .upsert(profileData, { onConflict: "id" });

    if (saveError) {
      setError(saveError.message);
    } else {
      onSaved(profileData);
      setMessage("Your student profile has been saved successfully.");
    }

    setSaving(false);
  }

  const completedFields = [
    form.full_name,
    form.university,
    form.degree,
    form.department,
    form.academic_year,
    form.bio,
  ].filter((value) => value.trim()).length;

  const completion = Math.round((completedFields / 6) * 100);

  if (loading) {
    return (
      <div style={{ padding: 35, color: "var(--text)" }}>
        <RefreshCw size={20} /> Loading your student profile...
      </div>
    );
  }

  return (
    <div className="profile">
      <div className="workspace-breadcrumb">
        <button onClick={() => navigate("home")}>Home</button> / Student profile
      </div>
      <section className="feature-hero">
        <div className="feature-hero-icon">
          <UserRound size={34} />
        </div>
        <span className="section-eyebrow">Student profile</span>
        <h1>Your academic profile</h1>
        <p>
          Your department, degree and bio help match you with research topics.
        </p>
      </section>
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--line)",
          borderRadius: 16,
          padding: 22,
          marginBottom: 25,
        }}
      >
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 15 }}
        >
          <div>
            <div style={{ color: "var(--ink)", fontWeight: 700 }}>
              Profile completion
            </div>
            <div style={{ color: "var(--sub)", fontSize: 14, marginTop: 6 }}>
              Fill in all six fields to complete your profile.
            </div>
          </div>

          <strong style={{ color: "var(--blue)", fontSize: 22 }}>
            {completion}%
          </strong>
        </div>

        <div
          style={{
            height: 8,
            background: "var(--line)",
            borderRadius: 20,
            marginTop: 17,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${completion}%`,
              background: "var(--blue)",
              borderRadius: 20,
              transition: "width 0.3s",
            }}
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--surface)",
          border: "1px solid var(--line)",
          borderRadius: 16,
          padding: 28,
        }}
      >
        <div style={{ marginBottom: 25 }}>
          <h2 style={{ color: "var(--ink)", fontSize: 19, margin: 0 }}>
            <UserRound
              size={19}
              style={{ marginRight: 9, verticalAlign: "middle" }}
            />
            Academic details
          </h2>

          <p style={{ color: "var(--sub)", fontSize: 14 }}>
            Only your name is required.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 350px), 1fr))",
            gap: "0 22px",
          }}
        >
          <Field label="Full name" icon={UserRound}>
            <input
              style={inputStyle}
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </Field>

          <Field label="University / Institution" icon={Building2}>
            <input
              style={inputStyle}
              name="university"
              value={form.university}
              onChange={handleChange}
              placeholder="Enter your university"
            />
          </Field>

          <Field label="Degree / Program" icon={GraduationCap}>
            <input
              style={inputStyle}
              name="degree"
              value={form.degree}
              onChange={handleChange}
              placeholder="e.g. B.Tech"
            />
          </Field>

          <Field label="Department / Branch" icon={BookOpen}>
            <input
              style={inputStyle}
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="e.g. Computer Science"
            />
          </Field>

          <Field label="Current academic year" icon={CalendarDays}>
            <select
              style={inputStyle}
              name="academic_year"
              value={form.academic_year}
              onChange={handleChange}
            >
              <option value="">Select academic year</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="5th Year">5th Year</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="Research Scholar">Research Scholar</option>
              <option value="PhD">PhD</option>
              <option value="Other">Other</option>
            </select>
          </Field>
        </div>

        <Field label="Academic bio" icon={FileText}>
          <textarea
            style={{
              ...inputStyle,
              minHeight: 125,
              resize: "vertical",
              lineHeight: 1.6,
            }}
            name="bio"
            value={form.bio}
            onChange={handleChange}
            placeholder="Describe your academic background, technical interests, projects and research goals..."
          />
        </Field>

        {error && (
          <div
            style={{
              background: "var(--pale-red)",
              color: "var(--danger)",
              padding: 13,
              borderRadius: 9,
              marginBottom: 18,
              fontSize: 14,
            }}
          >
            <AlertCircle
              size={16}
              style={{ marginRight: 7, verticalAlign: "middle" }}
            />
            {error}
          </div>
        )}

        {message && (
          <div
            style={{
              background: "var(--pale-green)",
              color: "var(--success)",
              padding: 13,
              borderRadius: 9,
              marginBottom: 18,
              fontSize: 14,
            }}
          >
            <CheckCircle2
              size={16}
              style={{ marginRight: 7, verticalAlign: "middle" }}
            />
            {message}
          </div>
        )}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              background: "var(--blue)",
              color: "white",
              border: 0,
              borderRadius: 9,
              padding: "13px 21px",
              fontWeight: 700,
              cursor: saving ? "wait" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            <Save size={17} />
            {saving ? "Saving..." : "Save Profile"}
          </button>

          <button
            type="button"
            onClick={loadProfile}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "transparent",
              color: "var(--text)",
              border: "1px solid var(--outline)",
              borderRadius: 9,
              padding: "13px 18px",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={16} />
            Reload Saved Data
          </button>
        </div>
      </form>
    </div>
  );
}
