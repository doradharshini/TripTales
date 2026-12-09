import { useState } from "react";
import { createMemory, deleteMemory, getMemories, setMemoryFavorite } from "../services/tripApi";
import { compressImage } from "../lib/image";
import FavoriteButton from "../components/FavoriteButton";
import EmptyState from "../components/EmptyState";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, SkeletonGrid } from "../components/LoadState";
import "./Journal.css"; // shared page/header layout
import "./MemoryGram.css";

const STICKERS = ["", "🎀", "🌸", "☁️", "⭐", "💌", "🦋", "🍓", "✨"];
const FILTERS = [
  { id: "", label: "Original" },
  { id: "pastel", label: "Pastel" },
  { id: "dreamy", label: "Dreamy" },
  { id: "warm", label: "Warm" },
  { id: "film", label: "Film" },
  { id: "bw", label: "B&W" },
];
const newMemory = () => ({ image: "", title: "", location: "", date: new Date().toISOString().slice(0, 10), description: "", sticker: "", imageFilter: "" });

function MemoryGram() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: memories, setData: setMemories, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getMemories({ search: debouncedSearch, favorite: favoritesOnly ? "true" : "" }, signal),
    [debouncedSearch, favoritesOnly],
  );

  const [form, setForm] = useState(newMemory);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setIsProcessingImage(true);
      setFormError("");
      const image = await compressImage(file);
      setForm((current) => ({ ...current, image }));
    } catch (imageError) {
      setFormError(imageError.message);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.image || !form.title.trim() || !form.location.trim() || !form.date) {
      setFormError("Please add a photo, title, location and date.");
      return;
    }
    try {
      setIsSaving(true);
      const saved = await createMemory(form);
      setSearch("");
      setMemories((current) => [saved, ...current]);
      reload();
      setForm(newMemory());
      setShowForm(false);
      setFormError("");
      toast("Memory saved");
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleFavorite = async (memory) => {
    const next = !memory.favorite;
    setMemories((current) => current.map((item) => (item.id === memory.id ? { ...item, favorite: next } : item)));
    try {
      await setMemoryFavorite(memory.id, next);
      if (favoritesOnly && !next) reload();
    } catch (favError) {
      setMemories((current) => current.map((item) => (item.id === memory.id ? { ...item, favorite: memory.favorite } : item)));
      toast(favError.message, "error");
    }
  };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteMemory(toDelete.id);
      setMemories((current) => current.filter((memory) => memory.id !== toDelete.id));
      toast("Memory deleted");
    } catch (deleteError) {
      toast(deleteError.message, "error");
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <main className="memorygram-page">
      <header className="memorygram-header"><div><span>YOUR TRAVEL STORIES</span><h1>MemoryGram</h1><p>Your journey, captured in moments.</p></div><button className="primary-button" type="button" onClick={() => { setShowForm((current) => !current); setFormError(""); }}>{showForm ? "Close" : "+ Add Memory"}</button></header>

      {showForm && (
        <section className="memory-form-section">
          <div className="memory-form-header"><span>NEW MEMORY</span><h2>Capture the moment</h2><p>Add a photo and tell the story behind it.</p></div>
          <form className="memory-form" onSubmit={handleSubmit} noValidate>
            <div className="memory-upload">
              {form.image ? (
                <div className="memory-preview"><img className={`img-filter img-filter--${form.imageFilter || "none"}`} src={form.image} alt="Memory preview" /><label className="change-photo" htmlFor="memory-file">Change photo<input id="memory-file" type="file" accept="image/*" onChange={handleImageChange} /></label></div>
              ) : (
                <label className="upload-box" htmlFor="memory-file"><strong>{isProcessingImage ? "Preparing photo..." : "＋ Add your photo"}</strong><span>Choose an image from your device</span><input id="memory-file" type="file" accept="image/*" onChange={handleImageChange} /></label>
              )}
            </div>
            <div className="memory-fields">
              <div className="form-group"><label htmlFor="memory-title">Memory title *</label><input id="memory-title" name="title" value={form.title} onChange={handleChange} placeholder="Sunset at the hills" /></div>
              <div className="memory-two-column">
                <div className="form-group"><label htmlFor="memory-location">Location *</label><input id="memory-location" name="location" value={form.location} onChange={handleChange} placeholder="Ooty" /></div>
                <div className="form-group"><label htmlFor="memory-date">Date *</label><input id="memory-date" type="date" name="date" value={form.date} onChange={handleChange} /></div>
              </div>
              {form.image && (
                <div className="form-group">
                  <span className="field-label">Photo filter</span>
                  <div className="pick-row" role="radiogroup" aria-label="Photo filter">
                    {FILTERS.map((f) => <button key={f.id || "none"} type="button" role="radio" aria-checked={form.imageFilter === f.id} className={form.imageFilter === f.id ? "active" : ""} onClick={() => setForm((c) => ({ ...c, imageFilter: f.id }))}>{f.label}</button>)}
                  </div>
                </div>
              )}
              <div className="form-group">
                <span className="field-label">Sticker</span>
                <div className="pick-row pick-row--stickers" role="radiogroup" aria-label="Sticker">
                  {STICKERS.map((s) => <button key={s || "none"} type="button" role="radio" aria-checked={form.sticker === s} className={form.sticker === s ? "active" : ""} onClick={() => setForm((c) => ({ ...c, sticker: s }))}>{s || "None"}</button>)}
                </div>
              </div>
              <div className="form-group"><label htmlFor="memory-description">Your story</label><textarea id="memory-description" name="description" rows="5" value={form.description} onChange={handleChange} placeholder="What happened in this moment?" /></div>
              {formError && <p className="status-message status-message--error" role="alert">{formError}</p>}
              <button className="primary-button" type="submit" disabled={isSaving || isProcessingImage}>{isSaving ? "Saving..." : "Save Memory"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="search-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search memories by title, place or story..." aria-label="Search memories" />
        <button type="button" className={`fav-filter ${favoritesOnly ? "fav-filter--on" : ""}`} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((f) => !f)}>{favoritesOnly ? "♥" : "♡"} Favourites</button>
        <span className="result-count">{memories.length} {memories.length === 1 ? "memory" : "memories"}</span>
      </section>

      {isLoading && <SkeletonGrid />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && (
        <section className="memories-section">
          <div className="memory-section-heading"><div><span>YOUR COLLECTION</span><h2>{debouncedSearch ? "Matching memories" : "Recent memories"}</h2></div></div>
          {memories.length === 0 ? (
            <EmptyState emoji={debouncedSearch || favoritesOnly ? "🔍" : "📸"} title={debouncedSearch || favoritesOnly ? "No memories match" : "Your story starts here"} text={debouncedSearch || favoritesOnly ? "Try a different search or clear the filter." : "Add your first travel memory — a photo, a sticker and a few words."} />
          ) : (
            <div className={`memory-grid ${isRefreshing ? "list-refreshing" : ""}`}>
              {memories.map((memory) => (
                <article className="memory-card" key={memory.id}>
                  <div className="memory-image">
                    <img className={`img-filter img-filter--${memory.imageFilter || "none"}`} src={memory.image} alt={memory.title} loading="lazy" />
                    {memory.sticker && <span className="memory-sticker" aria-hidden="true">{memory.sticker}</span>}
                    <FavoriteButton active={memory.favorite} label={memory.title} onToggle={() => toggleFavorite(memory)} className="heart-button--photo" />
                    <span className="memory-location">📍 {memory.location}</span>
                    <button className="delete-memory" type="button" onClick={() => setToDelete(memory)} aria-label={`Delete ${memory.title}`}>×</button>
                  </div>
                  <div className="memory-content">
                    <span className="memory-date">{memory.date}</span>
                    <h3>{memory.title}</h3>
                    <p>{memory.description || "A beautiful moment from the journey."}</p>
                    <div className="memory-footer"><span>{memory.location}</span><span>Memory</span></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {toDelete && <ConfirmDialog title="Delete this memory?" message={`"${toDelete.title}" and its photo will be permanently deleted.`} busy={isDeleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />}
    </main>
  );
}

export default MemoryGram;
