import { useState } from "react";
import { createMemory, deleteMemory, getMemories } from "../services/tripApi";
import { useApiData, useDebouncedValue } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, SkeletonGrid } from "../components/LoadState";
import "./Journal.css"; // shared page/header layout
import "./MemoryGram.css";

const newMemory = () => ({ image: "", title: "", location: "", date: new Date().toISOString().slice(0, 10), description: "" });

/** Shrinks a photo to max 1280px JPEG so uploads are fast and fit in the database. */
function compressImage(file, maxSize = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't a readable image.")); };
    img.src = url;
  });
}

function MemoryGram() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: memories, setData: setMemories, error, isLoading, isRefreshing, reload } = useApiData(
    (signal) => getMemories({ search: debouncedSearch }, signal),
    [debouncedSearch],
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
                <div className="memory-preview"><img src={form.image} alt="Memory preview" /><label className="change-photo" htmlFor="memory-file">Change photo<input id="memory-file" type="file" accept="image/*" onChange={handleImageChange} /></label></div>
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
              <div className="form-group"><label htmlFor="memory-description">Your story</label><textarea id="memory-description" name="description" rows="5" value={form.description} onChange={handleChange} placeholder="What happened in this moment?" /></div>
              {formError && <p className="status-message status-message--error" role="alert">{formError}</p>}
              <button className="primary-button" type="submit" disabled={isSaving || isProcessingImage}>{isSaving ? "Saving..." : "Save Memory"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="search-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search memories by title, place or story..." aria-label="Search memories" />
        <span className="result-count">{memories.length} {memories.length === 1 ? "memory" : "memories"}</span>
      </section>

      {isLoading && <SkeletonGrid />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && (
        <section className="memories-section">
          <div className="memory-section-heading"><div><span>YOUR COLLECTION</span><h2>{debouncedSearch ? "Matching memories" : "Recent memories"}</h2></div></div>
          {memories.length === 0 ? (
            <p className="status-message">{debouncedSearch ? "No memories match your search." : "Your story starts here. Add your first travel memory."}</p>
          ) : (
            <div className={`memory-grid ${isRefreshing ? "list-refreshing" : ""}`}>
              {memories.map((memory) => (
                <article className="memory-card" key={memory.id}>
                  <div className="memory-image">
                    <img src={memory.image} alt={memory.title} loading="lazy" />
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
