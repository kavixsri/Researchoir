import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Menu,
  X,
  LogOut,
  Search,
  UserRound,
  BookOpen,
  Compass,
  Bookmark,
} from "lucide-react";
import { groups, links, planned } from "../navigation";
import { guest, supabase } from "../supabase";
import { discoveryTopics } from "../pages/FeaturePage";

export function Brand({ navigate }) {
  const logo = (
    <>
      <img width="40" height="38" src="/favicon.svg" alt="" />
      Researchoir
    </>
  );
  return navigate ? (
    <button className="brand" onClick={() => navigate("home")}>
      {logo}
    </button>
  ) : (
    <span className="brand">{logo}</span>
  );
}

function Finder({ close, navigate, user }) {
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState([]);
  const dialog = useRef(null);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    let current = true;
    Promise.all([
      supabase
        .from("research_papers")
        .select("title,authors")
        .eq("user_id", user.id),
      supabase
        .from("saved_researchers")
        .select("full_name,primary_institution")
        .eq("user_id", user.id),
    ]).then(([papers, people]) => {
      if (current)
        setRecords([
          ...(papers.data || []).map((p) => [
            p.title,
            BookOpen,
            "papers",
            p.authors,
          ]),
          ...(people.data || []).map((p) => [
            p.full_name,
            Bookmark,
            "saved-researchers",
            p.primary_institution,
          ]),
        ]);
    });
    return () => {
      current = false;
      el.close();
    };
  }, [user.id]);
  const term = query.trim().toLowerCase();
  const options = [
    ...Object.entries(links)
      .filter(([id]) => id !== "home" && !planned.includes(id))
      .map(([id, [title, icon]]) => [title, icon, id]),
    ...records,
    ...discoveryTopics.map((t) => [t.title, Compass, "discovery", t.domain]),
  ].filter(([name, , , extra]) =>
    [name, extra].join(" ").toLowerCase().includes(term),
  );
  function open([name, , id]) {
    close();
    navigate(id, name === links[id][0] ? "" : name);
  }
  return (
    <dialog
      ref={dialog}
      className="finder"
      aria-label="Search workspace"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (options.length) open(options[0]);
          }}
        >
          <Search size={21} />
          <input
            autoFocus
            aria-label="Search"
            placeholder="Search tools, papers, topics and saved researchers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" onClick={close} aria-label="Close search">
            <X />
          </button>
        </form>
        <div className="results">
          {options.map((entry, i) => {
            const [name, Icon, id, extra] = entry;
            return (
              <button key={id + i} onClick={() => open(entry)}>
                <Icon size={18} />
                <span>
                  {name}
                  {extra && <small>{extra}</small>}
                </span>
              </button>
            );
          })}
          {!options.length && <p>No matches. Try a different topic or tool.</p>}
        </div>
      </div>
    </dialog>
  );
}

export default function Navbar({
  activePage,
  navigate,
  user,
  profile,
  onLogout,
}) {
  const [panel, setPanel] = useState("");
  const [searching, setSearching] = useState(false);
  const header = useRef(null);
  const close = () => setPanel("");
  function toggle(id) {
    setPanel(panel === id ? "" : id);
  }
  function go(id, filter) {
    close();
    navigate(id, filter);
  }
  function search() {
    close();
    setSearching(true);
  }
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") close();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search();
      }
    }
    function outside(e) {
      if (!header.current?.contains(e.target)) close();
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  const name = profile?.full_name || user.email || "Guest";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  function item(id) {
    const [title, Icon] = links[id];
    return (
      <button
        key={id}
        onClick={() => go(id)}
        aria-current={id === activePage ? "page" : undefined}
      >
        <Icon size={18} />
        {title}
        {planned.includes(id) && <small>Soon</small>}
      </button>
    );
  }
  return (
    <>
      <header className="topbar" ref={header}>
        <div className="shell bar">
          <Brand navigate={go} />
          <nav aria-label="Main navigation">
            <button
              className="nav"
              aria-current={activePage === "home" ? "page" : undefined}
              onClick={() => go("home")}
            >
              Home
            </button>
            {Object.entries(groups).map(([group, ids]) => (
              <div className="navgroup" key={group}>
                <button
                  className={
                    "nav " + (ids.includes(activePage) ? "selected" : "")
                  }
                  onClick={() => toggle(group)}
                  aria-expanded={panel === group}
                >
                  {group}
                  <ChevronDown size={15} />
                </button>
                {panel === group && (
                  <div className="popover">{ids.map(item)}</div>
                )}
              </div>
            ))}
          </nav>
          <div className="bar-actions">
            <button
              className="find"
              aria-label="Search workspace"
              title="Search (Ctrl + K)"
              onClick={search}
            >
              <Search size={21} />
            </button>
            <div className="navgroup">
              <button
                className="account"
                aria-label="Account menu"
                aria-expanded={panel === "account"}
                onClick={() => toggle("account")}
              >
                <span className="avatar">
                  {name === "Guest" ? <UserRound size={20} /> : initials}
                </span>
                <span className="name">{name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>
              {panel === "account" && (
                <div className="popover right">
                  {guest && <p>Guest changes stay in this browser.</p>}
                  {item("profile")}
                  {item("interests")}
                  <button onClick={onLogout}>
                    <LogOut size={18} />
                    {guest ? "Sign-in preview" : "Sign out"}
                  </button>
                </div>
              )}
            </div>
            <button
              className="hamburger"
              aria-label="Navigation menu"
              aria-expanded={panel === "mobile"}
              onClick={() => toggle("mobile")}
            >
              {panel === "mobile" ? <X /> : <Menu />}
            </button>
          </div>
          {panel === "mobile" && (
            <div className="popover mobile">{Object.keys(links).map(item)}</div>
          )}
        </div>
      </header>
      {searching && (
        <Finder user={user} close={() => setSearching(false)} navigate={go} />
      )}
    </>
  );
}
