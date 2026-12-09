import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";

import Navbar from "./components/NavBar";
import { ToastProvider } from "./components/Toast";
import { ThemeProvider } from "./theme/ThemeContext";
import BowLoader from "./components/BowLoader";
import EmptyState from "./components/EmptyState";
import Onboarding from "./components/Onboarding";

import Home from "./pages/Home";
import MyTrips from "./pages/MyTrips";

import "./App.css";
import "./components/Extras.css";

// Less-visited pages load on demand so the first paint is fast.
const CreateTrip = lazy(() => import("./pages/CreateTrip"));
const TripDetails = lazy(() => import("./pages/TripDetails"));
const MemoryGram = lazy(() => import("./pages/MemoryGram"));
const Journal = lazy(() => import("./pages/Journal"));
const Timeline = lazy(() => import("./pages/Timeline"));
const Wishlist = lazy(() => import("./pages/Wishlist"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <main style={{ padding: "140px 7% 60px", minHeight: "70vh" }}>
      <EmptyState emoji="🧸" title="Oops, lost in the clouds!" text="We couldn't find that page — let's get you back on the trail.">
        <Link className="primary-button" to="/">Back to home 🎀</Link>
      </EmptyState>
    </main>
  );
}

function AppLayout() {
  const { pathname } = useLocation();
  return (
    <div className="app-shell">
      {pathname === "/" && <Onboarding />}
      <Navbar />
      <div className="internal-content">
        <Suspense fallback={<main style={{ padding: "120px 7% 60px" }}><BowLoader /></main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/trips" element={<MyTrips />} />
            <Route path="/create-trip" element={<CreateTrip />} />
            <Route path="/trip/:id" element={<TripDetails />} />
            <Route path="/trip/:id/edit" element={<CreateTrip />} />
            <Route path="/memorygram" element={<MemoryGram />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <ScrollToTop />
          <AppLayout />
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
