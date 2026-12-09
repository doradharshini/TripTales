import { useState } from "react";
import { deleteTimelineEvent, getTimelineEvents } from "../services/tripApi";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, SkeletonRows } from "../components/LoadState";
import EmptyState from "../components/EmptyState";
import "./Timeline.css";

const eventImages = {
  itinerary: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=800&q=85",
  journal: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=85",
  memory: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=800&q=85",
};
const eventLabels = { itinerary: "Plan", journal: "Journal", memory: "Memory" };
const TYPES = [{ value: "all", label: "All moments" }, { value: "itinerary", label: "Plans" }, { value: "journal", label: "Journal" }, { value: "memory", label: "Memories" }];

function formatDate(dateValue) {
  if (!dateValue) return "Unknown date";
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function Timeline() {
  const toast = useToast();
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: events, setData: setEvents, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getTimelineEvents({ type, search: debouncedSearch, from, to }, signal),
    [type, debouncedSearch, from, to],
  );

  const filtersActive = type !== "all" || Boolean(debouncedSearch || from || to);

  const clearFilters = () => { setType("all"); setSearch(""); setFrom(""); setTo(""); };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteTimelineEvent(toDelete.type, toDelete.id);
      setEvents((current) => current.filter((item) => !(item.id === toDelete.id && item.type === toDelete.type)));
      toast("Moment deleted");
    } catch (deleteError) {
      toast(deleteError.message, "error");
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <main className="timeline-page">
      <header className="timeline-header">
        <div><span>YOUR JOURNEY</span><h1>Your Journey</h1><p>Your entire journey, day by day.</p></div>
        <div className="timeline-header__count"><strong>{events.length}</strong><span>{filtersActive ? "moments found" : "moments collected"}</span></div>
      </header>

      <section className="search-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your moments..." aria-label="Search timeline" />
        <div className="chip-row" aria-label="Filter timeline events">
          {TYPES.map((option) => <button className={type === option.value ? "active" : ""} type="button" key={option.value} onClick={() => setType(option.value)}>{option.label}</button>)}
        </div>
        <label className="date-filter">From <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></label>
        <label className="date-filter">To <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></label>
        {filtersActive && <button className="ghost-button" type="button" onClick={clearFilters}>Clear</button>}
      </section>

      {isLoading && <SkeletonRows />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && events.length === 0 && (
        <div className="empty-timeline"><EmptyState emoji={filtersActive ? "🔍" : "🕰️"} title={filtersActive ? "No moments match" : "No moments here yet"} text={filtersActive ? "Try a different search or date range." : "Add a trip activity, journal entry or memory and it will appear in your story."} /></div>
      )}
      {!isLoading && !error && events.length > 0 && (
        <section className={`timeline-story-list ${isRefreshing ? "list-refreshing" : ""}`}>
          {events.map((event, index) => (
            <article className="timeline-story-item" key={`${event.type}-${event.id}`}>
              <div className="timeline-story-item__date"><strong>{formatDate(event.date)}</strong><span>#{index + 1}</span></div>
              <div className="timeline-story-item__rail"><span className={`timeline-story-item__dot timeline-story-item__dot--${event.type}`}>{event.icon || "•"}</span></div>
              <div className="timeline-story-card">
                <div className="timeline-story-card__top"><span className="timeline-story-card__type">{eventLabels[event.type] || event.type}</span><time>{event.time || "12:00"}</time></div>
                <div className="timeline-story-card__content">
                  <div>
                    <h2>{event.title}</h2>
                    <p>{event.description || "A moment worth keeping from your journey."}</p>
                    <button className="timeline-delete" type="button" onClick={() => setToDelete(event)}>Delete moment</button>
                  </div>
                  <img src={eventImages[event.type] || eventImages.memory} alt="" loading="lazy" />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {toDelete && <ConfirmDialog title="Delete this moment?" message={`"${toDelete.title}" will be permanently deleted.`} busy={isDeleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />}
    </main>
  );
}

export default Timeline;
