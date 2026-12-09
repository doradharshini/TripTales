import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getTrips } from "../services/tripApi";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { ErrorState, SkeletonGrid } from "../components/LoadState";
import "./MyTrips.css";

const images = [
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85",
];
const STATUSES = ["All", "Upcoming", "Ongoing", "Completed"];

function MyTrips() {
  const [params, setParams] = useSearchParams();
  const searchRef = useRef(null);

  // filters live in the URL so refresh / back / sharing keep them
  const [search, setSearch] = useState(params.get("search") || "");
  const status = params.get("status") || "All";
  const sort = params.get("sort") || "newest";
  const debouncedSearch = useDebouncedValue(search, 300);

  useEffect(() => {
    if (params.get("focus") === "search") searchRef.current?.focus();
  }, [params]);

  const updateParam = (key, value, fallback) => {
    const next = new URLSearchParams(params);
    next.delete("focus");
    if (!value || value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const next = new URLSearchParams(window.location.search);
    if (debouncedSearch) next.set("search", debouncedSearch);
    else next.delete("search");
    if (next.toString() !== window.location.search.replace(/^\?/, "")) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data: trips, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getTrips({ search: debouncedSearch, status, sort }, signal),
    [debouncedSearch, status, sort],
  );

  const destinations = new Set(trips.map((trip) => trip.destination)).size;
  const filtersActive = Boolean(debouncedSearch) || status !== "All";

  return (
    <main className="my-trips-page">
      <header className="my-trips-page__header">
        <div><span className="my-trips-page__eyebrow">YOUR JOURNEYS</span><h1>My Trips</h1><p>All your adventures, planned and remembered.</p></div>
        <Link className="my-trips-page__create" to="/create-trip">+ Create Trip</Link>
      </header>

      <section className="my-trips-stats">
        <div className="my-trips-stat"><strong>{trips.length}</strong><span>{filtersActive ? "Matching trips" : "Total trips"}</span></div>
        <div className="my-trips-stat"><strong>{destinations}</strong><span>Destinations</span></div>
        <div className="my-trips-stat"><strong>{trips.filter((trip) => trip.status === "Ongoing").length}</strong><span>Ongoing</span></div>
        <div className="my-trips-stat"><strong>{trips.filter((trip) => trip.status === "Upcoming").length}</strong><span>Upcoming</span></div>
      </section>

      <section className="search-toolbar">
        <input ref={searchRef} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search trips, destinations or notes..." aria-label="Search trips" />
        <div className="chip-row" role="group" aria-label="Filter by status">
          {STATUSES.map((option) => (
            <button className={status === option ? "active" : ""} key={option} onClick={() => updateParam("status", option, "All")} type="button">{option}</button>
          ))}
        </div>
        <select value={sort} onChange={(event) => updateParam("sort", event.target.value, "newest")} aria-label="Sort trips">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="start">Start date</option>
          <option value="name">Name A–Z</option>
        </select>
      </section>

      {isLoading && <SkeletonGrid />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && trips.length === 0 && (
        <div className="status-message">
          <p>{filtersActive ? "No trips match your search." : "You haven't planned any trips yet."}</p>
          {filtersActive
            ? <button className="retry-button" type="button" onClick={() => { setSearch(""); setParams({}, { replace: true }); }}>Clear filters</button>
            : <Link className="my-trips-page__create" to="/create-trip">Create your first trip</Link>}
        </div>
      )}
      {!isLoading && !error && trips.length > 0 && (
        <section className={`my-trips-grid ${isRefreshing ? "list-refreshing" : ""}`}>
          {trips.map((trip, index) => (
            <Link className="my-trips-card" key={trip.id} to={`/trip/${trip.id}`}>
              <img className="my-trips-card__image" src={images[index % images.length]} alt="" loading="lazy" />
              <div className="my-trips-card__body">
                <h2>{trip.tripName}</h2>
                <p>📍 {trip.destination}</p>
                <p>📅 {trip.startDate} → {trip.endDate}</p>
                <div className="my-trips-card__footer">
                  <span className={`my-trips-card__status my-trips-card__status--${trip.status?.toLowerCase()}`}>{trip.status}</span>
                  <span className="my-trips-card__link">View trip →</span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}

export default MyTrips;
