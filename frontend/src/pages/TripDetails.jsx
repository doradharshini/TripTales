import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  createExpense,
  createItineraryItem,
  deleteExpense,
  deleteItineraryItem,
  deleteTrip,
  getExpenses,
  getItineraryItems,
  getTripById,
} from "../services/tripApi";
import { useApiData } from "../hooks/useApiData";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, SkeletonRows } from "../components/LoadState";
import "./TripDetails.css";

const CATEGORIES = ["Stay", "Food", "Transport", "Activities", "Shopping", "Other"];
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

  const trip = tripState.data;
  const itinerary = itineraryState.data;
  const expenses = expenseState.data;

  const groupedItinerary = useMemo(() => {
    const groups = {};
    itinerary.forEach((item) => (groups[item.dayNumber] ||= []).push(item));
    return Object.entries(groups).sort(([a], [b]) => Number(a) - Number(b))
      .map(([day, items]) => [day, [...items].sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""))]);
  }, [itinerary]);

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
    return <main className="trip-details-page"><SkeletonRows count={3} /></main>;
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
              <h1>{trip.tripName}</h1>
              <div className="trip-hero-meta">
                <span>📍 {trip.destination}</span>
                <span>📅 {trip.startDate} → {trip.endDate}</span>
              </div>
            </div>
            <div className="trip-hero-actions">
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
            {!itineraryState.isLoading && !itineraryState.error && itinerary.length === 0 && (
              <div className="empty-itinerary">
                <div className="empty-itinerary-icon">🗺️</div>
                <h3>Your itinerary is empty</h3>
                <p>Start planning your adventure by adding your first activity.</p>
                <button className="primary-button" type="button" onClick={() => openModal("activity")}>+ Add Your First Activity</button>
              </div>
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
                  <div className="empty-itinerary"><div className="empty-itinerary-icon">💰</div><h3>No expenses yet</h3><p>Add what you spend and keep an eye on your budget.</p></div>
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

      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} busy={isDeleting} onConfirm={runConfirmed} onCancel={() => setConfirm(null)} />}
    </main>
  );
}

export default TripDetails;
