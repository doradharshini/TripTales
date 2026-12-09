import { useState } from "react";
import { createJournalEntry, deleteJournalEntry, getJournalEntries } from "../services/tripApi";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import { ErrorState, SkeletonRows } from "../components/LoadState";
import "./Journal.css";

const MOODS = ["😊 Happy", "🤩 Excited", "😌 Peaceful", "❤️ Loved", "😴 Tired"];
const newEntry = () => ({ title: "", date: new Date().toISOString().slice(0, 10), location: "", mood: MOODS[0], description: "" });
const journalImages = [
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85",
];

function Journal() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [mood, setMood] = useState("All");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: entries, setData: setEntries, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getJournalEntries({ search: debouncedSearch, mood }, signal),
    [debouncedSearch, mood],
  );

  // all entries (unfiltered) power the mood tracker
  const { data: allEntries, reload: reloadAll } = useApiData((signal) => getJournalEntries({}, signal), []);
  const moodCounts = MOODS.map((m) => ({ mood: m, count: allEntries.filter((e) => e.mood === m).length }));
  const maxMood = Math.max(1, ...moodCounts.map((m) => m.count));
  const topMood = [...moodCounts].sort((a, b) => b.count - a.count)[0];

  const [selectedId, setSelectedId] = useState(null);
  const [journal, setJournal] = useState(newEntry);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const selectedEntry = entries.find((entry) => entry.id === selectedId) || entries[0];
  const filtersActive = Boolean(debouncedSearch) || mood !== "All";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setJournal((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!journal.title.trim() || !journal.date || !journal.location.trim() || !journal.description.trim()) {
      setFormError("Please fill in the title, date, location and story.");
      return;
    }
    try {
      setIsSaving(true);
      const savedEntry = await createJournalEntry(journal);
      // keep the list consistent with the active filters by reloading after a save
      setSearch("");
      setMood("All");
      setEntries((current) => [savedEntry, ...current]);
      reload();
      reloadAll();
      setSelectedId(savedEntry.id);
      setJournal(newEntry());
      setShowForm(false);
      setFormError("");
      toast("Journal entry saved");
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteJournalEntry(toDelete.id);
      setEntries((current) => current.filter((entry) => entry.id !== toDelete.id));
      setSelectedId(null);
      reloadAll();
      toast("Entry deleted");
    } catch (deleteError) {
      toast(deleteError.message, "error");
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <main className="journal-page">
      <header className="journal-header">
        <div><span>YOUR TRAVEL DIARY</span><h1>Travel Journal</h1><p>Write down the moments you never want to forget.</p></div>
        <button className="primary-button" type="button" onClick={() => { setShowForm((current) => !current); setFormError(""); }}>{showForm ? "Close" : "+ New Entry"}</button>
      </header>

      {showForm && (
        <section className="journal-form-section">
          <div className="journal-form-heading"><span>NEW JOURNAL ENTRY</span><h2>Tell your story</h2><p>Capture what happened, how you felt and where you were.</p></div>
          <form onSubmit={handleSubmit} noValidate>
            <div className="journal-form-grid">
              <div className="form-group"><label htmlFor="journal-title">Title *</label><input id="journal-title" name="title" value={journal.title} onChange={handleChange} placeholder="A beautiful morning" autoFocus /></div>
              <div className="form-group"><label htmlFor="journal-location">Location *</label><input id="journal-location" name="location" value={journal.location} onChange={handleChange} placeholder="Ooty" /></div>
              <div className="form-group"><label htmlFor="journal-date">Date *</label><input id="journal-date" type="date" name="date" value={journal.date} onChange={handleChange} /></div>
              <div className="form-group"><label htmlFor="journal-mood">Mood</label><select id="journal-mood" name="mood" value={journal.mood} onChange={handleChange}>{MOODS.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div className="form-group journal-description"><label htmlFor="journal-description">Your story *</label><textarea id="journal-description" name="description" rows="5" value={journal.description} onChange={handleChange} placeholder="What happened today?" /></div>
            </div>
            {formError && <p className="status-message status-message--error" role="alert">{formError}</p>}
            <div className="journal-form-actions"><button className="secondary-button" type="button" onClick={() => setShowForm(false)} disabled={isSaving}>Cancel</button><button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? "Saving..." : "Save Journal Entry"}</button></div>
          </form>
        </section>
      )}

      {allEntries.length > 0 && (
        <section className="mood-tracker" aria-label="Mood tracker">
          <div className="mood-tracker__head">
            <span className="mood-tracker__title">Your mood tracker</span>
            {topMood.count > 0 && <span className="mood-tracker__top">Mostly {topMood.mood} ♡</span>}
          </div>
          <div className="mood-tracker__bars">
            {moodCounts.map(({ mood: m, count }) => (
              <button key={m} type="button" className={`mood-bar ${mood === m ? "mood-bar--active" : ""}`} aria-pressed={mood === m} onClick={() => setMood(mood === m ? "All" : m)} title={`${count} ${count === 1 ? "entry" : "entries"}`}>
                <span className="mood-bar__fill" style={{ height: `${Math.max(6, (count / maxMood) * 100)}%` }} />
                <span className="mood-bar__emoji">{m.split(" ")[0]}</span>
                <span className="mood-bar__count">{count}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="search-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, place or story..." aria-label="Search journal" />
        <select value={mood} onChange={(event) => setMood(event.target.value)} aria-label="Filter by mood">
          <option value="All">All moods</option>
          {MOODS.map((m) => <option key={m}>{m}</option>)}
        </select>
        <span className="result-count">{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
      </section>

      {isLoading && <SkeletonRows />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && (
        <section className={`journal-workspace ${isRefreshing ? "list-refreshing" : ""}`}>
          <div className="journal-list-panel">
            <div className="journal-section-heading"><div><span>YOUR STORIES</span><h2>{filtersActive ? "Matching entries" : "Recent entries"}</h2></div></div>
            {entries.length === 0 ? (
              <EmptyState emoji={filtersActive ? "🔍" : "📖"} title={filtersActive ? "No entries match" : "Your diary is waiting"} text={filtersActive ? "Try a different search or mood." : "Write your first entry — how did today feel?"} />
            ) : (
              <div className="journal-list">
                {entries.map((entry, index) => (
                  <button className={`journal-card ${entry.id === selectedEntry?.id ? "journal-card--active" : ""}`} type="button" key={entry.id} onClick={() => setSelectedId(entry.id)}>
                    <img className="journal-card__image" src={journalImages[index % journalImages.length]} alt="" loading="lazy" />
                    <span className="journal-card__content"><strong>{entry.title}</strong><small>{entry.date} · {entry.location}</small></span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <article className="journal-detail-panel">
            {selectedEntry ? (
              <>
                <img className="journal-detail-panel__image" src={journalImages[entries.indexOf(selectedEntry) % journalImages.length]} alt="" />
                <div className="journal-detail-panel__body">
                  <span className="journal-detail-panel__meta">{selectedEntry.date} · {selectedEntry.location}</span>
                  <h2>{selectedEntry.title}</h2>
                  <p className="journal-detail-panel__mood">{selectedEntry.mood}</p>
                  <p>{selectedEntry.description}</p>
                  <button className="journal-delete" type="button" onClick={() => setToDelete(selectedEntry)}>Delete entry</button>
                </div>
              </>
            ) : <p className="status-message">Select a journal entry to read its story.</p>}
          </article>
        </section>
      )}

      {toDelete && <ConfirmDialog title="Delete this entry?" message={`"${toDelete.title}" will be permanently deleted.`} busy={isDeleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />}
    </main>
  );
}

export default Journal;
