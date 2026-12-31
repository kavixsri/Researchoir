import { useState } from "react";
import { supabase } from "../supabase";
import { Brand } from "../components/Navbar";
import { UserRound, Mail, Lock } from "lucide-react";

export default function Signup({ onSwitch, enterGuest }) {
  const [form, setForm] = useState({
    full_name: "",
    university: "",
    degree: "",
    department: "",
    academic_year: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSignup(event) {
    event.preventDefault();
    if (enterGuest) return;
    setError("");
    setSuccess("");

    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.full_name.trim(),
          university: form.university.trim(),
          degree: form.degree.trim(),
          department: form.department.trim(),
          academic_year: form.academic_year,
        },
      },
    });

    if (error) {
      setError(error.message);
    } else if (data.session) {
      setSuccess("Your account has been created. Opening your workspace...");
    } else {
      setSuccess(
        "Account created! Please check your email and verify your address before signing in.",
      );
    }

    setLoading(false);
  }

  return (
    <div className="auth-page">
      <aside>
        <Brand />
        <h2>
          From curiosity
          <br />
          to <em>contribution.</em>
        </h2>
      </aside>
      <div className="auth-card">
        <Brand />
        <div className="auth-heading">
          <span className="auth-eyebrow">JOIN RESEARCHOIR</span>
          <h1>Create your student account</h1>
          <p>Use your university details to get started.</p>
        </div>

        {enterGuest && (
          <div className="guest-info">
            <p>
              This preview saves work in this browser. Sign-in and registration
              are disabled.
            </p>
            <button className="primary" type="button" onClick={enterGuest}>
              Continue as guest
            </button>
          </div>
        )}
        <form onSubmit={handleSignup} className="auth-form">
          <fieldset disabled={!!enterGuest}>
            <div className="auth-grid">
              <div className="auth-field">
                <label htmlFor="signup-name">Full name</label>
                <div className="auth-input-wrap">
                  <UserRound size={18} />
                  <input
                    id="signup-name"
                    name="full_name"
                    placeholder="Your full name"
                    value={form.full_name}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-university">University / College</label>
                <div className="auth-input-wrap">
                  <input
                    id="signup-university"
                    name="university"
                    placeholder="Institution name"
                    value={form.university}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-degree">Degree</label>
                <div className="auth-input-wrap">
                  <input
                    id="signup-degree"
                    name="degree"
                    placeholder="e.g. B.Tech"
                    value={form.degree}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-department">Department / Branch</label>
                <div className="auth-input-wrap">
                  <input
                    id="signup-department"
                    name="department"
                    placeholder="e.g. Computer Science"
                    value={form.department}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>

              <div className="auth-field auth-full-field">
                <label htmlFor="signup-year">Current academic year</label>
                <div className="auth-input-wrap">
                  <select
                    id="signup-year"
                    name="academic_year"
                    value={form.academic_year}
                    onChange={updateField}
                    required
                  >
                    <option value="">Select your academic year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="5th Year">5th Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                    <option value="Research Scholar">Research Scholar</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="auth-field auth-full-field">
                <label htmlFor="signup-email">Email address</label>
                <div className="auth-input-wrap">
                  <Mail size={18} />
                  <input
                    id="signup-email"
                    type="email"
                    name="email"
                    placeholder="you@university.edu"
                    value={form.email}
                    onChange={updateField}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-password">Password</label>
                <div className="auth-input-wrap">
                  <Lock size={18} />
                  <input
                    id="signup-password"
                    type="password"
                    name="password"
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={updateField}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-confirm">Confirm password</label>
                <div className="auth-input-wrap">
                  <Lock size={18} />
                  <input
                    id="signup-confirm"
                    type="password"
                    name="confirmPassword"
                    placeholder="Repeat your password"
                    value={form.confirmPassword}
                    onChange={updateField}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>
            </div>

            {error && <div className="auth-error">{error}</div>}
            {success && <div className="auth-success">{success}</div>}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
            </button>
          </fieldset>
        </form>

        <p className="auth-switch">
          Already have an account?
          <button type="button" onClick={onSwitch}>
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
