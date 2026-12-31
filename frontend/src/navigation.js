import {
  Compass,
  Network,
  GraduationCap,
  Target,
  BookOpen,
  Bookmark,
  Mail,
  ClipboardList,
  UserRound,
  Feather,
  LayoutGrid,
} from "lucide-react";

export const links = {
  home: ["Home", LayoutGrid],
  discovery: ["Research topics", Compass],
  interdisciplinary: ["Interdisciplinary explorer", Network],
  professors: ["Find professors", GraduationCap],
  papers: ["Paper library", BookOpen],
  "saved-researchers": ["Saved researchers", Bookmark],
  interests: ["Research interests", Feather],
  profile: ["Student profile", UserRound],
  compatibility: ["Research compatibility", Target],
  outreach: ["Outreach copilot", Mail],
  tracker: ["Application tracker", ClipboardList],
};
export const groups = {
  Discover: ["discovery", "interdisciplinary", "professors"],
  "My library": ["papers", "saved-researchers", "interests"],
  Outreach: ["compatibility", "outreach", "tracker"],
};
export const planned = ["compatibility", "outreach", "tracker"];
