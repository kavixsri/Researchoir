import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  Trash2,
  RefreshCw,
  ExternalLink,
  GraduationCap,
} from "lucide-react";
import { supabase } from "../supabase";

export default function SavedResearchers({ userId, navigate, initialFilter }) {
  const [filter, setFilter] = useState(initialFilter || "");
  const [researchers, setResearchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  async function loadResearchers() {
    if (!userId) {
      setError("Your session could not be identified. Please log in again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("saved_researchers")
      .select("id, openalex_id, full_name, primary_institution, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setResearchers(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadResearchers();
  }, [userId]);

  async function removeResearcher(id) {
    if (!window.confirm("Remove this researcher from your saved list?")) {
      return;
    }

    setDeletingId(id);
    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("saved_researchers")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setResearchers((current) =>
        current.filter((researcher) => researcher.id !== id),
      );
      setSuccess("Researcher removed from your saved list.");
    }

    setDeletingId(null);
  }

  function getProfileUrl(openalexId) {
    if (!openalexId) return null;

    return openalexId.startsWith("http")
      ? openalexId
      : `https://openalex.org/${openalexId}`;
  }

  const visible = researchers.filter((r) =>
    [r.full_name, r.primary_institution]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase().trim()),
  );
  const panelStyle = {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: "12px",
    padding: "24px",
    marginTop: "24px",
  };

  const cardStyle = {
    background: "var(--canvas)",
    border: "1px solid var(--line)",
    borderRadius: "12px",
    padding: "18px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "14px",
    flexWrap: "wrap",
  };

  const buttonStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    padding: "9px 12px",
    border: "1px solid var(--outline)",
    borderRadius: "8px",
    background: "var(--light)",
    color: "var(--blue)",
    cursor: "pointer",
  };

  return (
    <div>
      <div className="workspace-breadcrumb">
        <button onClick={() => navigate("home")}>Home</button>
        <span>›</span>
        <span>Saved Researchers</span>
      </div>

      <section className="feature-hero">
        <div className="feature-hero-icon">
          <BookmarkCheck size={34} />
        </div>
        <span className="section-eyebrow">YOUR RESEARCH COLLECTION</span>
        <h1>Saved researchers</h1>
        <p>Review your shortlist and open a researcher’s publication record.</p>
      </section>

      <section style={panelStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <span className="section-eyebrow">PERSONAL SHORTLIST</span>
            <h2 style={{ color: "var(--ink)", marginTop: "8px" }}>
              My saved researchers
            </h2>
            <p style={{ color: "var(--sub)", fontSize: "14px" }}>
              {researchers.length} saved{" "}
              {researchers.length === 1 ? "researcher" : "researchers"}
            </p>
          </div>

          <button
            type="button"
            style={buttonStyle}
            onClick={loadResearchers}
            disabled={loading}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <input
          type="search"
          aria-label="Search saved researchers"
          placeholder="Search by name or institution"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="saved-filter"
          data-filter=""
        />
        {error && (
          <p role="alert" style={{ color: "var(--danger)", marginTop: "15px" }}>
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            style={{ color: "var(--success)", marginTop: "15px" }}
          >
            {success}
          </p>
        )}

        {loading ? (
          <p style={{ color: "var(--sub)", marginTop: "20px" }}>
            Loading your saved researchers...
          </p>
        ) : researchers.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "38px 12px",
              color: "var(--sub)",
            }}
          >
            <GraduationCap
              size={38}
              style={{ margin: "0 auto 12px", color: "var(--blue)" }}
            />
            <h3 style={{ color: "var(--ink)" }}>No saved researchers yet</h3>
            <p style={{ fontSize: "14px" }}>
              Visit Professor Discovery and save researchers you are interested
              in. They will appear here.
            </p>
            <button
              type="button"
              style={{ ...buttonStyle, marginTop: "16px" }}
              onClick={() => navigate("professors")}
            >
              Explore professors
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "13px", marginTop: "22px" }}>
            {!visible.length && (
              <p>
                No matching researchers. Try a different name or institution.
              </p>
            )}
            {visible.map((researcher) => {
              const profileUrl = getProfileUrl(researcher.openalex_id);

              return (
                <article key={researcher.id} style={cardStyle}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "13px",
                      flex: 1,
                      minWidth: "min(100%, 200px)",
                    }}
                  >
                    <GraduationCap size={27} color="var(--blue)" />

                    <div>
                      <h3
                        style={{
                          color: "var(--ink)",
                          fontSize: "16px",
                          margin: "0 0 6px",
                        }}
                      >
                        {researcher.full_name || "Name unavailable"}
                      </h3>

                      <p
                        style={{
                          color: "var(--sub)",
                          fontSize: "14px",
                          margin: 0,
                        }}
                      >
                        {researcher.primary_institution ||
                          "Institution not available"}
                      </p>

                      {profileUrl && (
                        <a
                          href={profileUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            color: "var(--blue)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            marginTop: "9px",
                            fontSize: "14px",
                          }}
                        >
                          Open OpenAlex profile <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    style={{ ...buttonStyle, color: "var(--danger)" }}
                    onClick={() => removeResearcher(researcher.id)}
                    disabled={deletingId === researcher.id}
                  >
                    <Trash2 size={15} />
                    {deletingId === researcher.id ? "Removing..." : "Remove"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
