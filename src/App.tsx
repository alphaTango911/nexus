// App.tsx
// This is the root of our app. Every page passes through here.
// React Router lives here — it watches the URL and decides what to render.

import { BrowserRouter, Routes, Route } from "react-router-dom";
// BrowserRouter  — wraps the whole app, enables routing
// Routes         — container for all our route definitions
// Route          — maps a URL path to a component

import Sidebar from "./components/Sidebar";
import InvestigationInbox from "./pages/InvestigationInbox";
import InvestigationDetail from "./pages/InvestigationDetail";
import Entity360 from "./pages/Entity360";

export default function App() {
  return (
    // BrowserRouter must wrap everything that uses routing.
    // Think of it as turning the "routing system" on.
    <BrowserRouter>
      {/* This outer div creates the two-column layout:
          sidebar on the left, main content on the right.
          "flex" = side by side. "min-h-screen" = full page height. */}
      <div className="flex min-h-screen bg-gray-50">
        {/* Left column — always visible */}
        <Sidebar />

        {/* Right column — this is where pages render.
            ml-56 = left margin of 224px (same width as sidebar)
            so content doesn't hide behind it.
            flex-1 = take all remaining horizontal space. */}
        <main className="ml-56 flex-1 min-h-screen">
          {/* Routes looks at the current URL and renders
              the first matching Route. */}
          <Routes>
            {/* When URL is exactly "/", show Inbox */}
            <Route path="/" element={<InvestigationInbox />} />
            <Route path="/case/:id" element={<InvestigationDetail />} />

            {/* When URL is "/entity", show Entity 360 */}
            <Route path="/entity" element={<Entity360 />} />

            {/* When URL is "/entity/ENT-001" (with an ID),
                also show Entity 360 — we'll use the ID inside it.
                The colon means "this part is a variable". */}
            <Route path="/entity/:id" element={<Entity360 />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
