import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  addPackingItem,
  createExpense,
  createItineraryItem,
  deleteExpense,
  deleteItineraryItem,
  deleteOutfit,
  deletePackingItem,
  deleteTrip,
  getExpenses,
  getItineraryItems,
  getOutfits,
  getPackingItems,
  getTripById,
  saveOutfit,
  setPackingItemPacked,
  setTripFavorite,
} from "../services/tripApi";
import { compressImage } from "../lib/image";
import { tripCountdown } from "../lib/countdown";
import FavoriteButton from "../components/FavoriteButton";
import EmptyState from "../components/EmptyState";
import BowLoader from "../components/BowLoader";
import { useApiData } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, SkeletonRows } from "../components/LoadState";
import "./TripDetails.css";

const CATEGORIES = ["Stay", "Food", "Transport", "Activities", "Shopping", "Other"];
const PACK_CATEGORIES = ["Clothes", "Skincare", "Makeup", "Accessories", "Electronics", "Documents", "Other"];
const PACK_EMOJI = { Clothes: "👗", Skincare: "🧴", Makeup: "💄", Accessories: "🕶️", Electronics: "🔌", Documents: "🪪", Other: "✨" };
const STARTER_LIST = [
  ["Tops & tees", "Clothes"], ["Dresses", "Clothes"], ["Comfy walking shoes", "Clothes"], ["Pyjamas", "Clothes"],
  ["Sunscreen", "Skincare"], ["Moisturiser", "Skincare"], ["Lip balm", "Skincare"],
  ["Makeup pouch", "Makeup"], ["Sunglasses", "Accessories"], ["Hair accessories", "Accessories"],
  ["Phone charger", "Electronics"], ["Power bank", "Electronics"], ["ID & tickets", "Documents"],
];
const emptyActivity = { dayNumber: 1, title: "", location: "", startTime: "", endTime: "", description: "" };
const today = () => new Date().toISOString().slice(0, 10);
const emptyExpense = () => ({ title: "", category: "Food", amount: "", date: today() });
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function dayCount(trip) {
  const days = Math.round((new Date(trip.endDate) - new Date(trip.startDate)) / 86400000) + 1;
  return Number.isFinite(days) && days > 0 ? days : 1;
}

function TripDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState("overview");
  const [modal, setModal] = useState(null); // "activity" | "expense" | null
  const [activityForm, setActivityForm] = useState(emptyActivity);
  const [expenseForm, setExpenseForm] = useState(emptyExpense());
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // { title, message, run }
  const [isDeleting, setIsDeleting] = useState(false);

  const tripState = useApiData((signal) => getTripById(id, signal), [id], null);
  const itineraryState = useApiData((signal) => getItineraryItems(id, signal), [id]);
  const expenseState = useApiData((signal) => getExpenses(id, signal), [id]);
  const packingState = useApiData((signal) => getPackingItems(id, signal), [id]);
  const outfitState = useApiData((signal) => getOutfits(id, signal), [id]);
  const [packForm, setPackForm] = useState({ name: "", category: "Clothes" });
  const [outfitDay, setOutfitDay] = useState(null);
  const [outfitForm, setOutfitForm] = useState({ description: "", image: "" });
  const [isImageBusy, setIsImageBusy] = useState(false);

  const trip = tripState.data;
  const itinerary = itineraryState.data;
  const expenses = expenseState.data;
  const packing = packingState.data;
  const outfits = outfitState.data;

  const groupedItinerary = useMemo(() => {
    const groups = {};
    itinerary.forEach((item) => (groups[item.dayNumber] ||= []).push(item));
    outfits.forEach((outfit) => (groups[outfit.dayNumber] ||= []));
    return Object.entries(groups).sort(([a], [b]) => Number(a) - Number(b))
      .map(([day, items]) => [day, [...items].sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""))]);
  }, [itinerary, outfits]);

  const packingGroups = useMemo(() => {
    const groups = {};
    packing.forEach((item) => (groups[item.category || "Other"] ||= []).push(item));
    return Object.entries(groups).sort(([a], [b]) => PACK_CATEGORIES.indexOf(a) - PACK_CATEGORIES.indexOf(b));
  }, [packing]);
  const packedCount = packing.filter((item) => item.packed).length;
  const packedPercent = packing.length ? Math.round((packedCount / packing.length) * 100) : 0;

  const spent = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const byCategory = useMemo(() => {
    const totals = {};
    expenses.forEach((e) => { totals[e.category || "Other"] = (totals[e.category || "Other"] || 0) + Number(e.amount); });
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const closeModal = () => { if (!isSaving) { setModal(null); setFormError(""); } };

  const openModal = (type) => {
    setFormError("");
    if (type === "activity") setActivityForm(emptyActivity);
    else setExpenseForm(emptyExpense());
    setModal(type);
  };

  const submitActivity = async (event) => {
    event.preventDefault();
    const days = dayCount(trip);
    const day = Number(activityForm.dayNumber);
    if (!activityForm.title.trim()) return setFormError("Give the activity a title.");
    if (!Number.isInteger(day) || day < 1 || day > days) return setFormError(`Day must be between 1 and ${days} for this trip.`);
    if (activityForm.startTime && activityForm.endTime && activityForm.endTime < activityForm.startTime) {
      return setFormError("End time can't be before the start time.");
    }
    try {
      setIsSaving(true);
      const saved = await createItineraryItem(id, {
        ...activityForm,
        dayNumber: day,
        title: activityForm.title.trim(),
        location: activityForm.location.trim(),
        description: activityForm.description.trim(),
      });
      itineraryState.setData((current) => [...current, saved]);
      toast("Activity added");
      setModal(null);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const submitExpense = async (event) => {
    event.preventDefault();
    const amount = Number(expenseForm.amount);
    if (!expenseForm.title.trim()) return setFormError("Describe the expense.");
    if (!(amount > 0)) return setFormError("Enter an amount greater than 0.");
    try {
      setIsSaving(true);
      const saved = await createExpense(id, { ...expenseForm, title: expenseForm.title.trim(), amount });
      expenseState.setData((current) => [saved, ...current]);
      toast("Expense added");
      setModal(null);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const askDelete = (title, message, run) => setConfirm({ title, message, run });

  const runConfirmed = async () => {
    try {
      setIsDeleting(true);
      await confirm.run();
    } catch (deleteError) {
      toast(deleteError.message, "error");
    } finally {
      setIsDeleting(false);
      setConfirm(null);
    }
  };

  const toggleFavorite = async () => {
    const next = !trip.favorite;
    tripState.setData((current) => ({ ...current, favorite: next }));
    try {
      await setTripFavorite(id, next);
      toast(next ? "Added to favourites" : "Removed from favourites");
    } catch (favError) {
      tripState.setData((current) => ({ ...current, favorite: !next }));
      toast(favError.message, "error");
    }
  };

  const submitPacking = async (event) => {
    event.preventDefault();
    if (!packForm.name.trim()) return;
    try {
      setIsSaving(true);
      const saved = await addPackingItem(id, { name: packForm.name.trim(), category: packForm.category });
      packingState.setData((current) => [...current, saved]);
      setPackForm((form) => ({ ...form, name: "" }));
    } catch (packError) {
      toast(packError.message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const addStarterList = async () => {
    try {
      setIsSaving(true);
      const saved = await Promise.all(STARTER_LIST.map(([name, category]) => addPackingItem(id, { name, category })));
      packingState.setData((current) => [...current, ...saved].sort((a, b) => a.id - b.id));
      toast("Starter list added");
    } catch (packError) {
      toast(packError.message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const togglePacked = async (item) => {
    const next = !item.packed;
    packingState.setData((current) => current.map((i) => (i.id === item.id ? { ...i, packed: next } : i)));
    try {
      await setPackingItemPacked(id, item.id, next);
    } catch (packError) {
      packingState.setData((current) => current.map((i) => (i.id === item.id ? { ...i, packed: item.packed } : i)));
      toast(packError.message, "error");
    }
  };

  const removePacking = async (item) => {
    try {
      await deletePackingItem(id, item.id);
      packingState.setData((current) => current.filter((i) => i.id !== item.id));
    } catch (packError) {
      toast(packError.message, "error");
    }
  };

  const openOutfit = (day) => {
    const existing = outfits.find((o) => o.dayNumber === Number(day));
    setOutfitForm({ description: existing?.description || "", image: existing?.image || "" });
    setFormError("");
    setOutfitDay(Number(day));
  };

  const closeOutfit = () => {
    if (!isSaving) setOutfitDay(null);
  };

  const pickOutfitPhoto = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setIsImageBusy(true);
      setFormError("");
      const image = await compressImage(file, 800, 0.75);
      setOutfitForm((form) => ({ ...form, image }));
    } catch (imageError) {
      setFormError(imageError.message);
    } finally {
      setIsImageBusy(false);
    }
  };

  const submitOutfit = async (event) => {
    event.preventDefault();
    if (!outfitForm.description.trim() && !outfitForm.image) return setFormError("Add a note or a photo for the outfit.");
    try {
      setIsSaving(true);
      const saved = await saveOutfit(id, outfitDay, { description: outfitForm.description.trim(), image: outfitForm.image });
      outfitState.setData((current) => [...current.filter((o) => o.dayNumber !== outfitDay), saved].sort((a, b) => a.dayNumber - b.dayNumber));
      toast("Outfit saved");
      setOutfitDay(null);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const removeOutfit = (day) => askDelete("Remove this outfit?", `Day ${day}'s outfit plan will be removed.`, async () => {
    await deleteOutfit(id, day);
    outfitState.setData((current) => current.filter((o) => o.dayNumber !== day));
    toast("Outfit removed");
  });

  const removeActivity = (activity) => askDelete("Delete activity?", `"${activity.title}" will be removed from the itinerary.`, async () => {
    await deleteItineraryItem(id, activity.id);
    itineraryState.setData((current) => current.filter((item) => item.id !== activity.id));
    toast("Activity deleted");
  });

  const removeExpense = (expense) => askDelete("Delete expense?", `"${expense.title}" (${money(expense.amount)}) will be removed.`, async () => {
    await deleteExpense(id, expense.id);
    expenseState.setData((current) => current.filter((item) => item.id !== expense.id));
    toast("Expense deleted");
  });

  const removeTrip = () => askDelete("Delete this trip?", "The trip, its itinerary and expenses will be permanently deleted.", async () => {
    await deleteTrip(id);
    toast("Trip deleted");
    void navigate("/trips", { replace: true });
  });

  if (tripState.isLoading) {
    return <main className="trip-details-page"><BowLoader text="Packing your trip…" /></main>;
  }

  if (tripState.error || !trip) {
    return (
      <main className="trip-details-page">
        <ErrorState message={tripState.error || "Trip not found"} onRetry={tripState.reload} />
        <p style={{ textAlign: "center" }}><Link to="/trips" className="primary-button">← Back to My Trips</Link></p>
      </main>
    );
  }

  const budget = Number(trip.budget || 0);
  const countdown = tripCountdown(trip);
  const budgetPercent = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const overBudget = budget > 0 && spent > budget;

  return (
    <main className="trip-details-page">
      <section className="trip-hero">
        <div className="trip-hero-content">
          <Link to="/trips" className="trip-back-link">← Back to My Trips</Link>
          <div className="trip-hero-main">
            <div>
              <span className="trip-status-badge">{trip.status}</span>
              {countdown && <span className={`countdown-chip countdown-chip--hero`}>⏳ {countdown.label}</span>}
              <h1>{trip.tripName}</h1>
              <div className="trip-hero-meta">
                <span>📍 {trip.destination}</span>
                <span>📅 {trip.startDate} → {trip.endDate}</span>
              </div>
            </div>
            <div className="trip-hero-actions">
              <FavoriteButton active={trip.favorite} label={trip.tripName} onToggle={toggleFavorite} className="heart-button--hero" />
              <button className="hero-action" type="button" onClick={() => window.print()}>🖨 Save as PDF</button>
              <Link className="hero-action" to={`/trip/${id}/edit`}>✎ Edit</Link>
              <button className="hero-action hero-action--danger" type="button" onClick={removeTrip}>🗑 Delete</button>
            </div>
          </div>
        </div>
      </section>

      <section className="trip-details-container">
        <div className="trip-summary-grid">
          <div className="trip-summary-card"><span>Destination</span><strong>{trip.destination}</strong></div>
          <div className="trip-summary-card"><span>Duration</span><strong>{dayCount(trip)} day{dayCount(trip) > 1 ? "s" : ""}</strong></div>
          <div className="trip-summary-card"><span>Budget</span><strong>{budget ? money(budget) : "Not set"}</strong></div>
          <div className="trip-summary-card"><span>Spent</span><strong className={overBudget ? "text-over" : ""}>{money(spent)}</strong></div>
        </div>

        <div className="trip-tabs" role="tablist">
          {[
            ["overview", "📋 Overview", null],
            ["itinerary", "🗺️ Itinerary", itinerary.length],
            ["packing", "🧳 Packing", packing.length],
            ["expenses", "💰 Expenses", expenses.length],
          ].map(([key, label, count]) => (
            <button key={key} type="button" role="tab" aria-selected={activeTab === key} className={activeTab === key ? "active" : ""} onClick={() => setActiveTab(key)}>
              {label}{count > 0 && <em>{count}</em>}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <section className="trip-panel">
            <div className="panel-heading"><div><span className="panel-label">YOUR JOURNEY</span><h2>About this trip</h2><p>Everything you need to know about this adventure.</p></div></div>
            <div className="trip-description">
              <div className="description-icon">✨</div>
              <div><h3>Trip story</h3><p>{trip.description || "You haven't added a description for this trip yet."}</p></div>
            </div>
            <div className="trip-info-grid">
              <div><span>Trip name</span><strong>{trip.tripName}</strong></div>
              <div><span>Destination</span><strong>{trip.destination}</strong></div>
              <div><span>Start date</span><strong>{trip.startDate}</strong></div>
              <div><span>End date</span><strong>{trip.endDate}</strong></div>
              <div><span>Planned activities</span><strong>{itinerary.length}</strong></div>
              <div><span>Created</span><strong>{trip.createdAt ? new Date(trip.createdAt).toLocaleDateString() : "-"}</strong></div>
            </div>
          </section>
        )}

        {activeTab === "itinerary" && (
          <section className="trip-panel">
            <div className="panel-heading itinerary-heading">
              <div><span className="panel-label">PLAN YOUR JOURNEY</span><h2>Itinerary</h2><p>Build your trip day by day.</p></div>
              <button className="primary-button" type="button" onClick={() => openModal("activity")}>+ Add Activity</button>
            </div>
            {itineraryState.error && <ErrorState message={itineraryState.error} onRetry={itineraryState.reload} />}
            {itineraryState.isLoading && <SkeletonRows count={2} />}
            {!itineraryState.isLoading && !itineraryState.error && groupedItinerary.length === 0 && (
              <EmptyState emoji="🗺️" title="Your itinerary is empty" text="Start planning your adventure by adding your first activity.">
                <button className="primary-button" type="button" onClick={() => openModal("activity")}>+ Add Your First Activity</button>
              </EmptyState>
            )}
            {groupedItinerary.length > 0 && (
              <div className="itinerary-list">
                {groupedItinerary.map(([day, activities]) => (
                  <div className="itinerary-day" key={day}>
                    <div className="day-header">
                      <div className="day-number">{day}</div>
                      <div>
                        <span>DAY {day}</span>
                        <h3>{new Date(new Date(trip.startDate).getTime() + (day - 1) * 86400000).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}</h3>
                      </div>
                    </div>
                    <div className="outfit-row">
                      {(() => {
                        const outfit = outfits.find((o) => o.dayNumber === Number(day));
                        return outfit ? (
                          <div className="outfit-card">
                            {outfit.image && <img src={outfit.image} alt={`Outfit for day ${day}`} />}
                            <div><span className="outfit-card__label">👗 Today's outfit</span><p>{outfit.description || "Outfit photo"}</p></div>
                            <div className="outfit-card__actions">
                              <button className="ghost-button" type="button" onClick={() => openOutfit(day)}>Edit</button>
                              <button className="row-delete" type="button" aria-label={`Remove outfit for day ${day}`} onClick={() => removeOutfit(Number(day))}>×</button>
                            </div>
                          </div>
                        ) : <button className="outfit-add" type="button" onClick={() => openOutfit(day)}>👗 + Plan outfit</button>;
                      })()}
                    </div>
                    <div className="activity-list">
                      {activities.map((activity) => (
                        <article className="activity-card" key={activity.id}>
                          <div className="activity-time">
                            <strong>{activity.startTime || "--:--"}</strong>
                            {activity.endTime && <span>to {activity.endTime}</span>}
                          </div>
                          <div className="activity-line"><div className="activity-dot" /></div>
                          <div className="activity-content">
                            <h3>{activity.title}</h3>
                            {activity.location && <span className="activity-location">📍 {activity.location}</span>}
                            {activity.description && <p>{activity.description}</p>}
                          </div>
                          <button className="row-delete" type="button" aria-label={`Delete ${activity.title}`} onClick={() => removeActivity(activity)}>×</button>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "packing" && (
          <section className="trip-panel">
            <div className="panel-heading itinerary-heading">
              <div><span className="panel-label">GET READY</span><h2>Packing list</h2><p>Tick things off as you pack.</p></div>
              {!packingState.isLoading && packing.length === 0 && <button className="secondary-button" type="button" onClick={addStarterList} disabled={isSaving}>✨ Add a starter list</button>}
            </div>
            {packingState.error && <ErrorState message={packingState.error} onRetry={packingState.reload} />}
            {packingState.isLoading && <SkeletonRows count={2} />}
            {!packingState.isLoading && !packingState.error && (
              <>
                <form className="packing-add" onSubmit={submitPacking}>
                  <input value={packForm.name} onChange={(e) => setPackForm({ ...packForm, name: e.target.value })} placeholder="Add an item… e.g. Sunscreen" aria-label="Item name" />
                  <select value={packForm.category} onChange={(e) => setPackForm({ ...packForm, category: e.target.value })} aria-label="Category">{PACK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                  <button className="primary-button" type="submit" disabled={isSaving}>+ Add</button>
                </form>
                {packing.length === 0 ? (
                  <EmptyState emoji="🧳" title="Nothing packed yet" text="Add items one by one, or start from a ready-made list." />
                ) : (
                  <>
                    <div className="budget-card">
                      <div className="budget-card__top"><span>{packedCount} of {packing.length} packed</span><span>{packedPercent}%</span></div>
                      <div className="budget-bar"><div className="budget-bar__fill" style={{ width: `${packedPercent}%` }} /></div>
                      {packedCount === packing.length && <small>All packed — have the best trip! 🎀</small>}
                    </div>
                    {packingGroups.map(([category, items]) => (
                      <div className="packing-group" key={category}>
                        <h3>{PACK_EMOJI[category] || "✨"} {category}</h3>
                        <ul className="packing-list">
                          {items.map((item) => (
                            <li key={item.id}>
                              <label><input type="checkbox" checked={item.packed} onChange={() => togglePacked(item)} /><span className={item.packed ? "packed" : ""}>{item.name}</span></label>
                              <button className="row-delete" type="button" aria-label={`Delete ${item.name}`} onClick={() => removePacking(item)}>×</button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </section>
        )}

        {activeTab === "expenses" && (
          <section className="trip-panel">
            <div className="panel-heading itinerary-heading">
              <div><span className="panel-label">KEEP TRACK</span><h2>Expenses</h2><p>See where the budget goes.</p></div>
              <button className="primary-button" type="button" onClick={() => openModal("expense")}>+ Add Expense</button>
            </div>
            {expenseState.error && <ErrorState message={expenseState.error} onRetry={expenseState.reload} />}
            {expenseState.isLoading && <SkeletonRows count={2} />}
            {!expenseState.isLoading && !expenseState.error && (
              <>
                <div className="budget-card">
                  <div className="budget-card__top">
                    <span>{money(spent)} spent</span>
                    <span>{budget ? `of ${money(budget)}` : "No budget set"}</span>
                  </div>
                  <div className="budget-bar"><div className={`budget-bar__fill ${overBudget ? "budget-bar__fill--over" : ""}`} style={{ width: `${budget ? budgetPercent : 0}%` }} /></div>
                  {budget > 0 && <small className={overBudget ? "text-over" : ""}>{overBudget ? `${money(spent - budget)} over budget` : `${money(budget - spent)} left`}</small>}
                  {byCategory.length > 0 && <div className="category-chips">{byCategory.map(([name, total]) => <span key={name}>{name} · {money(total)}</span>)}</div>}
                </div>
                {expenses.length === 0 ? (
                  <EmptyState emoji="💸" title="No expenses yet" text="Add what you spend and keep an eye on your budget." />
                ) : (
                  <ul className="expense-list">
                    {expenses.map((expense) => (
                      <li key={expense.id}>
                        <div><strong>{expense.title}</strong><small>{expense.category || "Other"} · {expense.date}</small></div>
                        <span>{money(expense.amount)}</span>
                        <button className="row-delete" type="button" aria-label={`Delete ${expense.title}`} onClick={() => removeExpense(expense)}>×</button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        )}
      </section>

      {modal === "activity" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="activity-modal" role="dialog" aria-modal="true" aria-label="Add activity" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div><span className="panel-label">NEW ACTIVITY</span><h2>Add to itinerary</h2><p>Add something memorable to your trip.</p></div>
              <button className="modal-close" onClick={closeModal} type="button" aria-label="Close">×</button>
            </div>
            <form className="activity-form" onSubmit={submitActivity} noValidate>
              <div className="activity-form-grid">
                <div className="form-group"><label htmlFor="activity-day">Day * (1–{dayCount(trip)})</label><input id="activity-day" type="number" name="dayNumber" min="1" max={dayCount(trip)} value={activityForm.dayNumber} onChange={(e) => setActivityForm({ ...activityForm, dayNumber: e.target.value })} /></div>
                <div className="form-group"><label htmlFor="activity-title">Activity *</label><input id="activity-title" name="title" placeholder="Visit Ooty Lake" value={activityForm.title} onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })} autoFocus /></div>
                <div className="form-group"><label htmlFor="activity-location">Location</label><input id="activity-location" name="location" placeholder="Ooty Lake" value={activityForm.location} onChange={(e) => setActivityForm({ ...activityForm, location: e.target.value })} /></div>
                <div className="form-group"><label htmlFor="activity-start">Start time</label><input id="activity-start" type="time" value={activityForm.startTime} onChange={(e) => setActivityForm({ ...activityForm, startTime: e.target.value })} /></div>
                <div className="form-group"><label htmlFor="activity-end">End time</label><input id="activity-end" type="time" value={activityForm.endTime} onChange={(e) => setActivityForm({ ...activityForm, endTime: e.target.value })} /></div>
                <div className="form-group full"><label htmlFor="activity-description">Description</label><textarea id="activity-description" rows="3" placeholder="What do you want to do here?" value={activityForm.description} onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })} /></div>
              </div>
              {formError && <p className="inline-error" role="alert">⚠️ {formError}</p>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={closeModal} disabled={isSaving}>Cancel</button>
                <button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? "Saving..." : "Add Activity →"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "expense" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="activity-modal" role="dialog" aria-modal="true" aria-label="Add expense" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div><span className="panel-label">NEW EXPENSE</span><h2>Add an expense</h2><p>Track what you spend on this trip.</p></div>
              <button className="modal-close" onClick={closeModal} type="button" aria-label="Close">×</button>
            </div>
            <form className="activity-form" onSubmit={submitExpense} noValidate>
              <div className="activity-form-grid">
                <div className="form-group full"><label htmlFor="expense-title">What was it for? *</label><input id="expense-title" placeholder="Hotel, taxi, dinner..." value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} autoFocus /></div>
                <div className="form-group"><label htmlFor="expense-amount">Amount (₹) *</label><input id="expense-amount" type="number" min="0" step="any" inputMode="decimal" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} /></div>
                <div className="form-group"><label htmlFor="expense-category">Category</label><select id="expense-category" value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div className="form-group"><label htmlFor="expense-date">Date</label><input id="expense-date" type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} /></div>
              </div>
              {formError && <p className="inline-error" role="alert">⚠️ {formError}</p>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={closeModal} disabled={isSaving}>Cancel</button>
                <button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? "Saving..." : "Add Expense →"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {outfitDay !== null && (
        <div className="modal-backdrop" onClick={closeOutfit}>
          <div className="activity-modal" role="dialog" aria-modal="true" aria-label="Plan outfit" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div><span className="panel-label">DAY {outfitDay}</span><h2>Plan your outfit</h2><p>A note, a photo, or both.</p></div>
              <button className="modal-close" onClick={closeOutfit} type="button" aria-label="Close">×</button>
            </div>
            <form className="activity-form" onSubmit={submitOutfit} noValidate>
              <div className="outfit-upload">
                {outfitForm.image ? <img src={outfitForm.image} alt="Outfit preview" /> : <span>👗</span>}
                <label className="ghost-button" htmlFor="outfit-photo">{isImageBusy ? "Preparing…" : outfitForm.image ? "Change photo" : "+ Add photo"}<input id="outfit-photo" type="file" accept="image/*" onChange={pickOutfitPhoto} hidden /></label>
              </div>
              <div className="form-group full"><label htmlFor="outfit-note">Outfit note</label><textarea id="outfit-note" rows="3" maxLength="500" placeholder="White sundress, straw hat and sandals…" value={outfitForm.description} onChange={(e) => setOutfitForm({ ...outfitForm, description: e.target.value })} /></div>
              {formError && <p className="inline-error" role="alert">⚠️ {formError}</p>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={closeOutfit} disabled={isSaving}>Cancel</button>
                <button type="submit" className="primary-button" disabled={isSaving || isImageBusy}>{isSaving ? "Saving..." : "Save outfit"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} busy={isDeleting} onConfirm={runConfirmed} onCancel={() => setConfirm(null)} />}

      <section className="print-sheet" aria-hidden="true">
        <h1>{trip.tripName}</h1>
        <p className="print-sheet__meta">📍 {trip.destination} · 📅 {trip.startDate} → {trip.endDate} · {dayCount(trip)} day{dayCount(trip) > 1 ? "s" : ""}{budget ? ` · Budget ${money(budget)}` : ""}</p>
        {trip.description && <p className="print-sheet__story">{trip.description}</p>}
        <h2>Itinerary</h2>
        {groupedItinerary.length === 0 ? <p>No activities planned yet.</p> : groupedItinerary.map(([day, activities]) => {
          const outfit = outfits.find((o) => o.dayNumber === Number(day));
          return (
            <div className="print-day" key={day}>
              <h3>Day {day}</h3>
              {outfit && <p className="print-outfit">👗 {outfit.description || "Outfit planned"}</p>}
              <ul>{activities.map((a) => <li key={a.id}><b>{a.startTime || "—"}</b> {a.title}{a.location ? ` — ${a.location}` : ""}</li>)}</ul>
            </div>
          );
        })}
        {packing.length > 0 && (<><h2>Packing list ({packedCount}/{packing.length})</h2><ul className="print-columns">{packing.map((i) => <li key={i.id}>{i.packed ? "☑" : "☐"} {i.name}</li>)}</ul></>)}
        {expenses.length > 0 && (<><h2>Expenses — {money(spent)}</h2><ul>{expenses.map((e) => <li key={e.id}>{e.title} ({e.category || "Other"}): {money(e.amount)}</li>)}</ul></>)}
        <p className="print-sheet__footer">Made with TripTales 🎀</p>
      </section>
    </main>
  );
}

export default TripDetails;
