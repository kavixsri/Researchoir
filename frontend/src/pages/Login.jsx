import { useState } from "react";
import { supabase } from "../supabase";
import { Brand } from "../components/Navbar";
import { Mail, Lock } from "lucide-react";

export default function Login({ onSwitch, enterGuest }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    if (enterGuest) return;
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setError(error.message);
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
          <span className="auth-eyebrow">WELCOME BACK</span>
          <h1>Sign in</h1>
          <p>Return to your research workspace.</p>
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
        <form onSubmit={handleLogin} className="auth-form">
          <fieldset disabled={!!enterGuest}>
            <label htmlFor="login-email">Email address</label>
            <div className="auth-input-wrap">
              <Mail size={18} />
              <input
                id="login-email"
                type="email"
                placeholder="you@university.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="login-password">Password</label>
            <div className="auth-input-wrap">
              <Lock size={18} />
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </fieldset>
        </form>

        <p className="auth-switch">
          Don't have an account?
          <button type="button" onClick={onSwitch}>
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}
