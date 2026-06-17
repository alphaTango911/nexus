// Sidebar.tsx
// This is a React component — a function that returns UI (JSX).
// JSX looks like HTML but it's actually JavaScript. React converts it
// into real browser elements.

import { NavLink } from "react-router-dom";
// NavLink is like a normal <a> tag but it knows about React Router.
// It automatically adds an "active" class when its URL matches the current page.

// ─── nav items ─────────────────────────────────────────────────────────────
// This is a plain JavaScript array. Each object describes one nav link.
// "to" is the URL path. "label" is what we show. "icon" is a CSS class
// from the Lucide icon library.
const navItems = [
  { to: "/",        label: "Inbox",        icon: "📥" },
  { to: "/entity",  label: "Entity 360",   icon: "🔍" },
];

// ─── component ─────────────────────────────────────────────────────────────
// A component is just a function that returns JSX.
// The name must start with a capital letter — that's how React tells
// components apart from regular HTML tags.
export default function Sidebar() {
  return (
    // The outer div is the sidebar container.
    // className is how you add CSS classes in JSX (can't use "class" — that's
    // a reserved JavaScript word).
    // Tailwind classes: w-56 = width 224px, h-screen = full viewport height,
    // flex flex-col = stack children vertically, border-r = right border.
    <div className="w-56 h-screen flex flex-col border-r border-gray-200 bg-white fixed left-0 top-0 z-10">

      {/* ── Logo / brand ── */}
      <div className="flex items-center gap-2 px-5 py-5 border-b border-gray-100">
        {/* This span is the shield emoji acting as our logo */}
        <span className="text-blue-600 text-xl">🛡️</span>
        <span className="font-semibold text-gray-900 text-base tracking-tight">
          Nexus
        </span>
        {/* A small badge showing this is a demo */}
        <span className="ml-auto text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
          Demo
        </span>
      </div>

      {/* ── Section label ── */}
      <div className="px-5 pt-5 pb-1">
        <p className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">
          Investigation
        </p>
      </div>

      {/* ── Nav links ── */}
      {/* This is JSX's version of a loop — .map() goes through each item
          in navItems and returns a NavLink for each one. The "key" prop
          is required by React whenever you loop — it helps React track
          which item is which. */}
      <nav className="flex flex-col gap-0.5 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            // className can be a function when using NavLink.
            // It receives { isActive } and we use it to change styles
            // depending on whether this link matches the current URL.
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* ── Bottom section — status ── */}
      {/* mt-auto pushes this to the bottom of the flex column */}
      <div className="mt-auto px-5 py-4 border-t border-gray-100">
        <div className="flex items-center gap-2">
          {/* Green dot = live indicator */}
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-gray-400">Live data feed</span>
        </div>
        <p className="text-[11px] text-gray-300 mt-1">
          Nexus Intelligence v0.1
        </p>
      </div>
    </div>
  );
}