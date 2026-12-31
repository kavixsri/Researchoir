import { useEffect, useState } from "react";
import {
  Compass,
  UserRound,
  LayoutGrid,
  ChevronDown,
  BookOpen,
  Bookmark,
  Feather,
  Plus,
  Minus,
} from "lucide-react";
import { discoveryTopics } from "./FeaturePage";
import { links, planned } from "../navigation";
import { supabase } from "../supabase";

const tools = [
  [
    "discovery",
    "Discover topics",
    "Explore research questions in fields that interest you.",
  ],
  [
    "papers",
    "Paper library",
    "Collect papers, save links and keep reading notes.",
  ],
  [
    "professors",
    "Find professors",
    "Find researchers through their published work.",
  ],
  [
    "interests",
    "Research interests",
    "Choose subjects to shape your recommendations.",
  ],
];

export default function Home({ navigate, profile, userId }) {
  const [expanded, setExpanded] = useState(false);
  const [counts, setCounts] = useState([]);
  const [field, setField] = useState("All fields");
  const [more, setMore] = useState(false);
  useEffect(() => {
    let current = true;
    Promise.all(
      ["research_interests", "research_papers", "saved_researchers"].map(
        (table) =>
          supabase
            .from(table)
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId),
      ),
    ).then((results) => {
      if (current)
        setCounts(results.map((r) => r.count ?? r.data?.length ?? "–"));
    });
    return () => {
      current = false;
    };
  }, [userId]);
  const topics = discoveryTopics.filter(
    (t) => field === "All fields" || t.domain === field,
  );
  return (
    <>
      <section className="hero">
        <div className="shell">
          <div className="intro">
            <div className="eyebrow">Student research workspace</div>
            <h1>
              From curiosity
              <br />
              to <em>contribution.</em>
            </h1>
            <p>
              Explore research topics, build your paper library and find
              professors who share your interests.
            </p>
            <div className="buttons">
              <button className="primary" onClick={() => navigate("discovery")}>
                <Compass size={19} />
                Explore topics
              </button>
              <button className="secondary" onClick={() => navigate("profile")}>
                <UserRound size={18} />
                {profile?.full_name ? "My profile" : "Set up profile"}
              </button>
            </div>
          </div>
        </div>
      </section>
      <div className="shell">
        <section className="toolkit">
          <div className="section-heading">
            <h2>Research toolkit</h2>
            <span />
            <button
              className="text-link"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
            >
              <LayoutGrid size={16} />
              {expanded ? "Show fewer" : "All tools"}
            </button>
          </div>
          <div className="cards">
            {tools.map(([id, title, copy], i) => (
              <button key={id} onClick={() => navigate(id)} className="tool">
                <span className={"plate art" + i} aria-hidden="true" />
                <strong>{title}</strong>
                <span>{copy}</span>
              </button>
            ))}
          </div>
          {expanded && (
            <div className="additional">
              {[
                "profile",
                "interdisciplinary",
                "saved-researchers",
                ...planned,
              ].map((id) => {
                const [label, Icon] = links[id];
                return (
                  <button key={id} onClick={() => navigate(id)}>
                    <Icon size={19} />
                    {label}
                    {planned.includes(id) && <small>Soon</small>}
                  </button>
                );
              })}
            </div>
          )}
        </section>
        <div className="lower">
          <section>
            <div className="section-heading">
              <h2>Explore by field</h2>
              <select
                aria-label="Filter topics by field"
                value={field}
                onChange={(e) => {
                  setField(e.target.value);
                  setMore(false);
                }}
              >
                {[
                  "All fields",
                  ...new Set(discoveryTopics.map((t) => t.domain)),
                ].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
            {topics.slice(0, more ? topics.length : 3).map((topic) => (
              <details className="topic" key={topic.title}>
                <summary>
                  <span>
                    <small>{topic.domain}</small>
                    {topic.title}
                  </span>
                  <Plus size={18} />
                  <Minus size={18} />
                </summary>
                <p>{topic.description}</p>
                <ul>
                  {topic.questions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
                <p>
                  <b>Methods</b> · {topic.methods}
                </p>
              </details>
            ))}
            {topics.length > 3 && (
              <button
                className="text-link show-more"
                aria-expanded={more}
                onClick={() => setMore(!more)}
              >
                {more ? "Show fewer" : "More topics"}
                <ChevronDown size={16} />
              </button>
            )}
          </section>
          <aside className="summary">
            <h2>Your workspace</h2>
            {[
              [Feather, "Research interests", "interests"],
              [BookOpen, "Saved papers", "papers"],
              [Bookmark, "Saved researchers", "saved-researchers"],
            ].map(([Icon, label, id], i) => (
              <button key={id} onClick={() => navigate(id)}>
                <Icon size={18} />
                {label}
                <strong>{counts[i] ?? "–"}</strong>
              </button>
            ))}
            <img src="/notebook.webp" alt="" loading="lazy" />
          </aside>
        </div>
      </div>
    </>
  );
}
