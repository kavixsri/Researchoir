import { useEffect, useState } from "react";
import Navbar, { Brand } from "./components/Navbar";
import Home from "./pages/Home";
import FeaturePage from "./pages/FeaturePage";
import StudentProfile from "./pages/StudentProfile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { supabase, guest } from "./supabase";
import { links } from "./navigation";

const guestSession = { user: { id: "guest" } };
function readRoute() {
  const name = window.location.hash.slice(1);
  return Object.hasOwn(links, name) ? name : "home";
}

export default function App() {
  const [session, setSession] = useState(guest ? guestSession : null);
  const [authLoading, setAuthLoading] = useState(!guest);
  const [authView, setAuthView] = useState("login");
  const [activePage, setActivePage] = useState(readRoute);
  const [filter, setFilter] = useState("");
  const [profile, setProfile] = useState(null);
  const user = session?.user;

  useEffect(() => {
    function changed(e) {
      if (e.type === "popstate") setFilter("");
      setActivePage(readRoute());
      window.scrollTo(0, 0);
    }
    window.addEventListener("popstate", changed);
    return () => window.removeEventListener("popstate", changed);
  }, []);
  useEffect(() => {
    document.title = links[activePage][0] + " · Researchoir";
  }, [activePage]);
  useEffect(() => {
    if (guest || !supabase) return;
    let mounted = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) {
        setSession(next);
        setAuthLoading(false);
        if (!next) setProfile(null);
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, university, degree, department, academic_year, bio")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled || error) return;
      if (data) {
        setProfile(data);
        return;
      }
      const meta = user.user_metadata || {};
      const initial = {
        id: user.id,
        full_name: meta.full_name || "",
        university: meta.university || "",
        degree: meta.degree || "",
        department: meta.department || "",
        academic_year: meta.academic_year || "",
      };
      setProfile(initial);
      if (!guest) await supabase.from("profiles").insert(initial);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function navigate(id, text = "") {
    setFilter(text);
    if (readRoute() !== id) window.history.pushState(null, "", "#" + id);
    setActivePage(id);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (filter)
      document
        .querySelector("[data-filter]")
        ?.scrollIntoView({ block: "center" });
  }, [filter, activePage]);
  async function handleLogout() {
    if (guest) setSession(null);
    else {
      const { error } = await supabase.auth.signOut();
      if (error) {
        window.alert(error.message);
        return;
      }
    }
    setAuthView("login");
    navigate("home");
  }

  if (!supabase || authLoading)
    return (
      <div className="loading">
        <Brand />
        <p>
          {supabase
            ? "Opening your workspace…"
            : "Add your Supabase configuration or start the guest preview with npm run demo."}
        </p>
      </div>
    );
  if (!session) {
    const Screen = authView === "signup" ? Signup : Login;
    return (
      <Screen
        onSwitch={() => setAuthView(authView === "signup" ? "login" : "signup")}
        enterGuest={guest ? () => setSession(guestSession) : undefined}
      />
    );
  }
  return (
    <div className="app-layout" key={user.id}>
      <Navbar
        {...{ navigate, activePage }}
        profile={profile}
        user={user}
        onLogout={handleLogout}
      />
      <main
        key={activePage + filter}
        className={activePage === "home" ? "dashboard" : "page-content shell"}
      >
        {activePage === "home" ? (
          <Home navigate={navigate} profile={profile} userId={user.id} />
        ) : activePage === "profile" ? (
          <StudentProfile
            userId={user.id}
            onSaved={setProfile}
            navigate={navigate}
          />
        ) : (
          <FeaturePage
            initialFilter={filter}
            {...{ activePage, navigate }}
            userId={user.id}
          />
        )}
      </main>
      <footer>
        <div className="shell">
          <Brand navigate={navigate} />
          <span>
            {guest
              ? "Guest workspace · Saved in this browser"
              : "© 2026 Researchoir"}
          </span>
          <button onClick={() => navigate("profile")}>Student profile</button>
        </div>
      </footer>
    </div>
  );
}
