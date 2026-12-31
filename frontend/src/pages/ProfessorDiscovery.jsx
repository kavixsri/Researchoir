import { useEffect, useMemo, useState } from "react";
import {
  GraduationCap,
  Search,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  Mail,
  ExternalLink,
  Building2,
  Microscope,
  Users,
  X,
} from "lucide-react";
import { supabase, guest } from "../supabase";
import sample from "../sample.json";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

const styles = {
  panel: {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: "12px",
    padding: "24px",
    marginTop: "24px",
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    background: "var(--canvas)",
    color: "var(--ink)",
    border: "1px solid var(--outline)",
    borderRadius: "9px",
    outline: "none",
    fontSize: "14px",
    boxSizing: "border-box",
  },
  button: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "10px 14px",
    border: "1px solid var(--outline)",
    borderRadius: "9px",
    background: "var(--light)",
    color: "var(--blue)",
    cursor: "pointer",
    fontWeight: 600,
  },
  primaryButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "11px 15px",
    border: "none",
    borderRadius: "9px",
    background: "var(--blue)",
    color: "#ffffff",
    cursor: "pointer",
    fontWeight: 600,
  },
  card: {
    background: "var(--canvas)",
    border: "1px solid var(--line)",
    borderRadius: "12px",
    padding: "19px",
    minWidth: 0,
  },
  muted: {
    color: "var(--sub)",
    fontSize: "14px",
    lineHeight: 1.7,
  },
  label: {
    display: "grid",
    gap: "8px",
    color: "var(--text)",
    fontSize: "14px",
  },
};

export default function ProfessorDiscovery({ userId, navigate }) {
  const [researchers, setResearchers] = useState([]);
  const [savedResearchers, setSavedResearchers] = useState([]);
  const [search, setSearch] = useState("");
  const [institutionFilter, setInstitutionFilter] =
    useState("All institutions");
  const [view, setView] = useState("all");

  const [loading, setLoading] = useState(false);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [totalResearchers, setTotalResearchers] = useState(0);

  // Load saved researchers from Supabase.
  async function loadSavedResearchers() {
    if (!userId) {
      setSavedLoading(false);
      return;
    }

    setSavedLoading(true);

    const { data, error: savedError } = await supabase
      .from("saved_researchers")
      .select("id, openalex_id, full_name, primary_institution, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (savedError) {
      setError(`Could not load your shortlist: ${savedError.message}`);
      setSavedResearchers([]);
    } else {
      setSavedResearchers(data || []);
    }

    setSavedLoading(false);
  }

  useEffect(() => {
    loadSavedResearchers();
  }, [userId]);

  // Search real researchers through the FastAPI/OpenAlex backend.
  async function searchResearchers(event) {
    if (event) event.preventDefault();

    const query = search.trim();

    if (query.length < 2) {
      setError("Enter at least two characters to search for researchers.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setResearchers([]);
    setTotalResearchers(0);

    try {
      let result;
      if (import.meta.env.MODE === "guest") {
        const needle = query.toLowerCase();
        const results = sample.filter((person) =>
          [
            person.full_name,
            ...person.institutions,
            ...person.keywords,
            ...person.research_topics,
            ...person.publications.map((p) => p.title),
          ]
            .join(" ")
            .toLowerCase()
            .includes(needle),
        );
        result = { results, count: results.length };
      } else {
        const response = await fetch(
          `${API_BASE_URL}/api/researchers/search?q=${encodeURIComponent(query)}&limit=30`,
        );
        result = await response.json().catch(() => null);
        if (!result) throw new Error("The research API did not return JSON. Check the server URL.");
        if (!response.ok)
          throw new Error(typeof result.detail === "string" ? result.detail : "Researcher search failed. Check your search term.");
      }
      const records = Array.isArray(result.results) ? result.results : [];
      setView("all");
      setResearchers(records);
      setTotalResearchers(result.count ?? records.length);
      setSearchedQuery(query);
      setInstitutionFilter("All institutions");

      if (records.length === 0) {
        setError("No researchers were found. Try a different research topic.");
      }
    } catch (searchError) {
      setError(searchError instanceof TypeError
        ? "Could not reach the research API. Please try again."
        : searchError.message);
    } finally {
      setLoading(false);
    }
  }

  // Save or remove a researcher from the personal shortlist.
  async function toggleSaved(researcher) {
    if (!userId || savingId !== null) return;

    const researcherId = researcher.openalex_id;

    if (!researcherId) {
      setError("This researcher does not have a valid OpenAlex ID.");
      return;
    }

    setSavingId(researcherId);
    setError("");
    setSuccess("");

    const existing = savedResearchers.find(
      (item) => item.openalex_id === researcherId,
    );

    if (existing) {
      const { error: deleteError } = await supabase
        .from("saved_researchers")
        .delete()
        .eq("user_id", userId)
        .eq("openalex_id", researcherId);

      if (deleteError) {
        setError(`Could not remove researcher: ${deleteError.message}`);
      } else {
        setSavedResearchers((current) =>
          current.filter((item) => item.openalex_id !== researcherId),
        );

        setSuccess(`${researcher.full_name} removed from your shortlist.`);
      }
    } else {
      const primaryInstitution =
        researcher.primary_institution ||
        researcher.institutions?.[0] ||
        "Institution not specified";

      const { data, error: insertError } = await supabase
        .from("saved_researchers")
        .insert({
          user_id: userId,
          openalex_id: researcherId,
          full_name: researcher.full_name,
          primary_institution: primaryInstitution,
        })
        .select("id, openalex_id, full_name, primary_institution, created_at")
        .single();

      if (insertError) {
        setError(`Could not save researcher: ${insertError.message}`);
      } else {
        setSavedResearchers((current) => [data, ...current]);
        setSuccess(`${researcher.full_name} added to your shortlist.`);
      }
    }

    setSavingId(null);
  }

  const institutions = useMemo(() => {
    const values = researchers.flatMap(
      (researcher) => researcher.institutions || [],
    );

    return [
      "All institutions",
      ...new Set(values.filter(Boolean).sort((a, b) => a.localeCompare(b))),
    ];
  }, [researchers]);

  const filteredResearchers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (view === "saved") {
      return savedResearchers.filter((researcher) => {
        const searchableText = [
          researcher.full_name,
          researcher.primary_institution,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return !query || searchableText.includes(query);
      });
    }

    return researchers.filter((researcher) => {
      const matchesInstitution =
        institutionFilter === "All institutions" ||
        (researcher.institutions || []).includes(institutionFilter);

      return matchesInstitution;
    });
  }, [researchers, savedResearchers, search, institutionFilter, view]);

  function clearFilters() {
    setSearch("");
    setInstitutionFilter("All institutions");
  }

  function isSaved(researcherId) {
    return savedResearchers.some((item) => item.openalex_id === researcherId);
  }

  return (
    <div className="feature-workspace">
      <div className="workspace-breadcrumb">
        <button onClick={() => navigate("home")}>Home</button>
        <span>›</span>
        <span>Professor Discovery</span>
      </div>

      <section className="feature-hero">
        <div className="feature-hero-icon">
          <GraduationCap size={34} />
        </div>

        <span className="section-eyebrow">Professor discovery</span>

        <h1>Find professors</h1>

        <p>
          Explore published work and shortlist researchers you might want to
          contact.
        </p>
      </section>

      <section style={styles.panel}>
        <span className="section-eyebrow">
          {guest ? "OpenAlex sample" : "Live search"}
        </span>

        <h2 style={{ color: "var(--ink)", marginTop: "8px" }}>
          Explore academic researchers
        </h2>

        <p style={styles.muted}>
          {guest
            ? "Search 24 sample OpenAlex profiles. Try robotics, computer vision or renewable energy."
            : "Search OpenAlex by topic, researcher name or academic field."}
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(min(100%, 150px),1fr))",
            gap: "12px",
            marginTop: "20px",
          }}
        >
          <div style={styles.card}>
            <Users size={21} color="var(--blue)" />
            <p style={styles.muted}>Search results</p>
            <h2 style={{ color: "var(--ink)", margin: 0 }}>
              {totalResearchers}
            </h2>
          </div>

          <div style={styles.card}>
            <BookmarkCheck size={21} color="var(--success)" />
            <p style={styles.muted}>My shortlist</p>
            <h2 style={{ color: "var(--ink)", margin: 0 }}>
              {savedResearchers.length}
            </h2>
          </div>

          <div style={styles.card}>
            <Building2 size={21} color="var(--blue)" />
            <p style={styles.muted}>Institutions found</p>
            <h2 style={{ color: "var(--ink)", margin: 0 }}>
              {institutions.length - 1}
            </h2>
          </div>
        </div>

        <form
          onSubmit={searchResearchers}
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginTop: "22px",
          }}
        >
          <div style={{ position: "relative", flex: "1 1 250px" }}>
            <Search
              size={17}
              style={{
                position: "absolute",
                left: "13px",
                top: "13px",
                color: "var(--sub)",
              }}
            />

            <input
              style={{ ...styles.input, paddingLeft: "40px" }}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Try machine learning, robotics, AI..."
              maxLength={200} aria-label="Search researchers"
            />
          </div>

          <button
            type="submit"
            style={{
              ...styles.primaryButton,
              opacity: loading ? 0.7 : 1,
            }}
            disabled={loading}
          >
            <Search size={16} />
            {loading ? "Searching..." : "Search researchers"}
          </button>
        </form>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginTop: "20px",
          }}
        >
          <div style={{ display: "flex", gap: "9px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setView("all")}
              style={{
                ...styles.button,
                background: view === "all" ? "var(--select)" : "var(--light)",
                borderColor: view === "all" ? "var(--blue)" : "var(--outline)",
              }}
            >
              All researchers
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setView("saved");
              }}
              style={{
                ...styles.button,
                background: view === "saved" ? "var(--select)" : "var(--light)",
                borderColor:
                  view === "saved" ? "var(--blue)" : "var(--outline)",
              }}
            >
              <Bookmark size={15} />
              My shortlist ({savedResearchers.length})
            </button>
          </div>

          <button
            type="button"
            style={styles.button}
            onClick={() => {
              if (view === "saved") {
                loadSavedResearchers();
              } else if (search.trim().length >= 2) {
                searchResearchers();
              }
            }}
            disabled={loading || savedLoading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {view === "all" && (
          <div style={{ marginTop: "17px" }}>
            <label style={styles.label}>
              Filter by institution
              <select
                style={styles.input}
                value={institutionFilter}
                onChange={(event) => setInstitutionFilter(event.target.value)}
              >
                {institutions.map((institution) => (
                  <option key={institution} value={institution}>
                    {institution}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
            marginTop: "17px",
          }}
        >
          <p style={styles.muted}>
            {view === "all"
              ? searchedQuery
                ? `Results for "${searchedQuery}"`
                : "Enter a topic or researcher name to begin discovery."
              : "Your personally saved researchers."}
          </p>

          <button type="button" style={styles.button} onClick={clearFilters}>
            <X size={14} />
            Clear filters
          </button>
        </div>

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
      </section>

      <section style={styles.panel}>
        <span className="section-eyebrow">
          {view === "saved" ? "YOUR PERSONAL COLLECTION" : "OPENALEX DISCOVERY"}
        </span>

        <h2 style={{ color: "var(--ink)", marginTop: "8px" }}>
          {view === "saved" ? "My saved researchers" : "Researcher results"}
        </h2>

        {loading && view === "all" ? (
          <p style={styles.muted}>Searching academic research records...</p>
        ) : savedLoading && view === "saved" ? (
          <p style={styles.muted}>Loading your shortlist...</p>
        ) : filteredResearchers.length === 0 ? (
          <div style={{ textAlign: "center", padding: "35px 12px" }}>
            {view === "saved" ? (
              <Bookmark size={35} color="var(--blue)" />
            ) : (
              <Microscope size={35} color="var(--blue)" />
            )}

            <h3 style={{ color: "var(--ink)", marginTop: "13px" }}>
              {view === "saved"
                ? "Your shortlist is empty"
                : searchedQuery
                  ? "No matching researchers found"
                  : "Start your researcher discovery"}
            </h3>

            <p style={styles.muted}>
              {view === "saved"
                ? "Search for researchers and save the people whose work matches your interests."
                : searchedQuery
                  ? "Try another research topic or change your filters."
                  : "Search for a research topic to discover researchers and their publications."}
            </p>

            {view === "saved" && (
              <button
                type="button"
                style={styles.primaryButton}
                onClick={() => setView("all")}
              >
                Browse researchers
              </button>
            )}
          </div>
        ) : (
          <>
            <p style={styles.muted}>
              Showing {filteredResearchers.length}{" "}
              {view === "saved" ? "saved researchers" : "researchers"}.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(min(100%, 285px),1fr))",
                gap: "15px",
                marginTop: "18px",
              }}
            >
              {filteredResearchers.map((researcher) => {
                const researcherId = researcher.openalex_id;
                const researcherSaved = isSaved(researcherId);
                const isSaving = savingId === researcherId;

                return (
                  <article key={researcherId} style={styles.card}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "12px",
                      }}
                    >
                      <div
                        style={{
                          width: "43px",
                          height: "43px",
                          borderRadius: "12px",
                          display: "grid",
                          placeItems: "center",
                          background: "var(--light)",
                          color: "var(--blue)",
                          flexShrink: 0,
                        }}
                      >
                        <GraduationCap size={23} />
                      </div>

                      <button
                        type="button"
                        style={{
                          ...styles.button,
                          color: researcherSaved
                            ? "var(--success)"
                            : "var(--blue)",
                          opacity: isSaving ? 0.6 : 1,
                        }}
                        onClick={() => toggleSaved(researcher)}
                        disabled={savingId !== null}
                        aria-label={
                          researcherSaved
                            ? "Remove from shortlist"
                            : "Save to shortlist"
                        }
                      >
                        {researcherSaved ? (
                          <>
                            <BookmarkCheck size={16} />
                            {isSaving ? "Updating..." : "Saved"}
                          </>
                        ) : (
                          <>
                            <Bookmark size={16} />
                            {isSaving ? "Saving..." : "Save"}
                          </>
                        )}
                      </button>
                    </div>

                    <h3
                      style={{
                        color: "var(--ink)",
                        margin: "17px 0 7px",
                      }}
                    >
                      {researcher.full_name}
                    </h3>

                    <p
                      style={{
                        color: "var(--blue)",
                        fontSize: "14px",
                        margin: "0 0 12px",
                      }}
                    >
                      {researcher.institutions?.length
                        ? researcher.institutions.join(", ")
                        : researcher.primary_institution ||
                          "Institution not specified"}
                    </p>

                    <div style={{ display: "grid", gap: "9px" }}>
                      <div>
                        <span style={{ color: "var(--sub)", fontSize: "12px" }}>
                          ACADEMIC POSITION
                        </span>

                        <p
                          style={{
                            color: "var(--text)",
                            fontSize: "14px",
                            margin: "3px 0 0",
                          }}
                        >
                          {researcher.academic_position || "Not verified"}
                        </p>
                      </div>

                      <div>
                        <span style={{ color: "var(--sub)", fontSize: "12px" }}>
                          DATA SOURCE
                        </span>

                        <p
                          style={{
                            color: "var(--text)",
                            fontSize: "14px",
                            margin: "3px 0 0",
                          }}
                        >
                          {researcher.profile_source || "OpenAlex"}
                        </p>
                      </div>

                      {researcher.publications?.length > 0 && (
                        <div>
                          <span
                            style={{ color: "var(--sub)", fontSize: "12px" }}
                          >
                            RECENT PUBLICATIONS IN RESULTS
                          </span>

                          <div
                            style={{
                              display: "grid",
                              gap: "10px",
                              marginTop: "8px",
                            }}
                          >
                            {researcher.publications.map((paper, index) => (
                              <div
                                key={`${paper.title}-${index}`}
                                style={{
                                  borderLeft: "2px solid var(--blue)",
                                  paddingLeft: "10px",
                                }}
                              >
                                <p
                                  style={{
                                    color: "var(--text)",
                                    fontSize: "14px",
                                    lineHeight: 1.5,
                                    margin: 0,
                                  }}
                                >
                                  {paper.title || "Untitled publication"}
                                </p>

                                <span
                                  style={{
                                    color: "var(--sub)",
                                    fontSize: "12px",
                                  }}
                                >
                                  {paper.publication_year || "Year unavailable"}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "12px",
                        marginTop: "17px",
                        paddingTop: "14px",
                        borderTop: "1px solid var(--line)",
                      }}
                    >
                      {researcher.profile_url && (
                        <a
                          href={researcher.profile_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "var(--success)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "14px",
                            textDecoration: "none",
                          }}
                        >
                          Open researcher profile
                          <ExternalLink size={13} />
                        </a>
                      )}

                      {researcher.openalex_id && (
                        <a
                          href={researcher.openalex_id}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "var(--blue)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "14px",
                            textDecoration: "none",
                          }}
                        >
                          OpenAlex record
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section className="feature-next">
        <Mail size={23} />

        <div>
          <strong>Ready to contact a researcher?</strong>
          <p>
            Save researchers first, then use your shortlist when preparing
            personalized academic outreach.
          </p>
        </div>

        <button onClick={() => navigate("outreach")}>
          Outreach copilot · Coming soon
        </button>
      </section>
    </div>
  );
}
