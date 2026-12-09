import { useState } from "react";
import { Link } from "react-router-dom";
import { addWishlistItem, deleteWishlistItem, getWishlist, setWishlistDone } from "../services/tripApi";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import { ErrorState, SkeletonGrid } from "../components/LoadState";
import "./Wishlist.css";

const EMOJIS = ["🌴", "🏔️", "🌊", "🗼", "🏰", "🌸", "🍝", "🎡", "🏝️", "🦋"];
const FILTERS = [
  { value: "all", label: "All dreams" },
  { value: "false", label: "Still dreaming" },
  { value: "true", label: "Visited ✓" },
];

function Wishlist() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [done, setDone] = useState("all");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: items, setData: setItems, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getWishlist({ search: debouncedSearch, done }, signal),
    [debouncedSearch, done],
  );

  const [form, setForm] = useState({ destination: "", note: "", emoji: EMOJIS[0] });
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtersActive = Boolean(debouncedSearch) || done !== "all";

  const submit = async (event) => {
    event.preventDefault();
    if (!form.destination.trim()) {
      setFormError("Where do you dream of going?");
      return;
    }
    try {
      setIsSaving(true);
      const saved = await addWishlistItem({ ...form, destination: form.destination.trim(), note: form.note.trim() });
      setSearch("");
      setDone("all");
      setItems((current) => [saved, ...current]);
      reload();
      setForm({ destination: "", note: "", emoji: EMOJIS[0] });
      setShowForm(false);
      setFormError("");
      toast("Added to your wishlist");
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDone = async (item) => {
    const next = !item.done;
    setItems((current) => current.map((i) => (i.id === item.id ? { ...i, done: next } : i)));
    try {
      await setWishlistDone(item.id, next);
      toast(next ? `${item.destination} — dream achieved! ✨` : "Back on the dream list");
      if (done !== "all") reload();
    } catch (toggleError) {
      setItems((current) => current.map((i) => (i.id === item.id ? { ...i, done: item.done } : i)));
      toast(toggleError.message, "error");
    }
  };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteWishlistItem(toDelete.id);
      setItems((current) => current.filter((i) => i.id !== toDelete.id));
      toast("Removed from wishlist");
    } catch (deleteError) {
      toast(deleteError.message, "error");
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  };

  const doneCount = items.filter((i) => i.done).length;

  return (
    <main className="wishlist-page">
      <header className="wishlist-header">
        <div>
          <span className="wishlist-eyebrow">BUCKET LIST</span>
          <h1>Dream Destinations</h1>
          <p>Places you can't wait to see — turn them into trips when you're ready.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => { setShowForm((s) => !s); setFormError(""); }}>
          {showForm ? "Close" : "+ Add a dream"}
        </button>
      </header>

      {showForm && (
        <form className="wishlist-form" onSubmit={submit} noValidate>
          <div className="wishlist-emoji-row" role="radiogroup" aria-label="Pick a sticker">
            {EMOJIS.map((emoji) => (
              <button key={emoji} type="button" role="radio" aria-checked={form.emoji === emoji} className={form.emoji === emoji ? "active" : ""} onClick={() => setForm({ ...form, emoji })}>
                {emoji}
              </button>
            ))}
          </div>
          <div className="wishlist-form__fields">
            <div className="form-group"><label htmlFor="wish-destination">Destination *</label><input id="wish-destination" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="Santorini, Greece" autoFocus /></div>
            <div className="form-group"><label htmlFor="wish-note">Why do you want to go?</label><input id="wish-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Blue domes and sunsets…" /></div>
          </div>
          {formError && <p className="inline-error" role="alert">⚠️ {formError}</p>}
          <div className="wishlist-form__actions">
            <button className="secondary-button" type="button" onClick={() => setShowForm(false)} disabled={isSaving}>Cancel</button>
            <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? "Saving..." : "Save dream"}</button>
          </div>
        </form>
      )}

      <section className="search-toolbar">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your dreams..." aria-label="Search wishlist" />
        <div className="chip-row">
          {FILTERS.map((f) => <button key={f.value} type="button" className={done === f.value ? "active" : ""} onClick={() => setDone(f.value)}>{f.label}</button>)}
        </div>
        <span className="result-count">{doneCount} of {items.length} visited</span>
      </section>

      {isLoading && <SkeletonGrid count={3} />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && items.length === 0 && (
        <EmptyState emoji="🌈" title={filtersActive ? "No dreams match" : "Your wishlist is empty"} text={filtersActive ? "Try a different search or filter." : "Add the places you dream of — Paris, Bali, Kyoto…"}>
          {!filtersActive && <button className="primary-button" type="button" onClick={() => setShowForm(true)}>+ Add your first dream</button>}
        </EmptyState>
      )}
      {!isLoading && !error && items.length > 0 && (
        <section className={`wishlist-grid ${isRefreshing ? "list-refreshing" : ""}`}>
          {items.map((item) => (
            <article className={`wish-card ${item.done ? "wish-card--done" : ""}`} key={item.id}>
              <span className="wish-card__emoji" aria-hidden="true">{item.emoji || "🌴"}</span>
              <h2>{item.destination}</h2>
              {item.note && <p>{item.note}</p>}
              <div className="wish-card__actions">
                <label className="wish-card__check">
                  <input type="checkbox" checked={item.done} onChange={() => toggleDone(item)} />
                  {item.done ? "Visited" : "Mark visited"}
                </label>
                {!item.done && (
                  <Link className="wish-card__plan" to={`/create-trip?destination=${encodeURIComponent(item.destination)}&note=${encodeURIComponent(item.note || "")}`}>
                    Plan this trip →
                  </Link>
                )}
                <button className="row-delete" type="button" aria-label={`Remove ${item.destination}`} onClick={() => setToDelete(item)}>×</button>
              </div>
            </article>
          ))}
        </section>
      )}

      {toDelete && <ConfirmDialog title="Remove this dream?" message={`"${toDelete.destination}" will be removed from your wishlist.`} confirmLabel="Remove" busy={isDeleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />}
    </main>
  );
}

export default Wishlist;
