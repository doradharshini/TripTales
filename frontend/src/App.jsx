import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";

import Navbar from "./components/NavBar";
import { ToastProvider } from "./components/Toast";
import { SkeletonRows } from "./components/LoadState";

import Home from "./pages/Home";
import MyTrips from "./pages/MyTrips";

import "./App.css";

// Less-visited pages load on demand so the first paint is fast.
const CreateTrip = lazy(() => import("./pages/CreateTrip"));
const TripDetails = lazy(() => import("./pages/TripDetails"));
const MemoryGram = lazy(() => import("./pages/MemoryGram"));
const Journal = lazy(() => import("./pages/Journal"));
const Timeline = lazy(() => import("./pages/Timeline"));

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
      <div className="status-message">
        <h1 style={{ fontFamily: "Playfair Display, Georgia, serif" }}>Page not found</h1>
        <p>That page doesn't exist.</p>
        <Link className="retry-button" to="/">Back to home</Link>
      </div>
    </main>
  );
}

function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="internal-content">
        <Suspense fallback={<main style={{ padding: "120px 7% 60px" }}><SkeletonRows /></main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/trips" element={<MyTrips />} />
            <Route path="/create-trip" element={<CreateTrip />} />
            <Route path="/trip/:id" element={<TripDetails />} />
            <Route path="/trip/:id/edit" element={<CreateTrip />} />
            <Route path="/memorygram" element={<MemoryGram />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/timeline" element={<Timeline />} />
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
      <ToastProvider>
        <ScrollToTop />
        <AppLayout />
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
