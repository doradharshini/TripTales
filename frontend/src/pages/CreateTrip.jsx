import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createTrip, getTripById, updateTrip } from "../services/tripApi";
import { useToast } from "../components/Toast";
import { ErrorState } from "../components/LoadState";
import "./CreateTrip.css";

const initialTrip = { tripName: "", destination: "", startDate: "", endDate: "", budget: "", description: "" };

/** Used for both "Create a trip" (/create-trip) and "Edit trip" (/trip/:id/edit). */
function CreateTrip() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const toast = useToast();
  const [trip, setTrip] = useState(() => ({
    ...initialTrip,
    destination: params.get("destination") || "",
    description: params.get("note") || "",
  }));
  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    const controller = new AbortController();
    getTripById(id, controller.signal)
      .then((data) => setTrip({
        tripName: data.tripName || "",
        destination: data.destination || "",
        startDate: data.startDate || "",
        endDate: data.endDate || "",
        budget: data.budget ?? "",
        description: data.description || "",
      }))
      .catch((e) => e.name !== "AbortError" && setLoadError(e.message))
      .finally(() => !controller.signal.aborted && setIsLoading(false));
    return () => controller.abort();
  }, [id, isEdit]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setTrip((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!trip.tripName.trim() || !trip.destination.trim() || !trip.startDate || !trip.endDate) {
      setError("Please fill in the trip name, destination and dates.");
      return;
    }
    if (trip.endDate < trip.startDate) {
      setError("End date cannot be before the start date.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      const payload = {
        ...trip,
        tripName: trip.tripName.trim(),
        destination: trip.destination.trim(),
        budget: trip.budget === "" ? null : Number(trip.budget),
      };
      if (isEdit) {
        await updateTrip(id, payload);
        toast("Trip updated");
        void navigate(`/trip/${id}`);
      } else {
        const saved = await createTrip(payload);
        toast("Trip created — time to plan it!");
        void navigate(`/trip/${saved.id}`);
      }
    } catch (submitError) {
      setError(submitError.message);
      setIsSubmitting(false);
    }
  };

  if (loadError) return <main className="create-trip-page"><ErrorState message={loadError} /></main>;
  if (isLoading) return <main className="create-trip-page"><div className="skeleton" style={{ minHeight: 420 }} /></main>;

  return (
    <main className="create-trip-page">
      <header className="create-trip-page__header">
        <span className="create-trip-page__eyebrow">{isEdit ? "EDIT TRIP" : "NEW ADVENTURE"}</span>
        <h1>{isEdit ? "Edit your trip" : "Create a New Trip"}</h1>
        <p>{isEdit ? "Update the details of this journey." : "Every great journey starts with a plan."}</p>
      </header>
      <div className="create-trip-layout">
        <form className="create-trip-form" onSubmit={handleSubmit} noValidate>
          <div className="create-trip-form__section"><h2>Tell us about the journey</h2><p>We will keep everything organized in one place.</p></div>
          <div className="create-trip-form__grid">
            <div className="create-trip-form__field"><label htmlFor="tripName">Trip title *</label><input id="tripName" name="tripName" value={trip.tripName} onChange={handleChange} placeholder="e.g. Manali Adventure" autoFocus /></div>
            <div className="create-trip-form__field"><label htmlFor="destination">Destination *</label><input id="destination" name="destination" value={trip.destination} onChange={handleChange} placeholder="e.g. Manali, India" /></div>
            <div className="create-trip-form__field"><label htmlFor="startDate">Start date *</label><input id="startDate" type="date" name="startDate" value={trip.startDate} onChange={handleChange} /></div>
            <div className="create-trip-form__field"><label htmlFor="endDate">End date *</label><input id="endDate" type="date" name="endDate" min={trip.startDate || undefined} value={trip.endDate} onChange={handleChange} /></div>
            <div className="create-trip-form__field"><label htmlFor="budget">Budget (₹)</label><input id="budget" type="number" min="0" name="budget" value={trip.budget} onChange={handleChange} placeholder="10000" /></div>
            <div className="create-trip-form__field create-trip-form__field--full"><label htmlFor="description">Trip description</label><textarea id="description" name="description" rows="5" value={trip.description} onChange={handleChange} placeholder="Tell us about your trip..." /></div>
          </div>
          {error && <p className="create-trip-form__error" role="alert">{error}</p>}
          <div className="create-trip-form__actions">
            <button className="create-trip-form__cancel" type="button" onClick={() => navigate(isEdit ? `/trip/${id}` : "/trips")} disabled={isSubmitting}>Cancel</button>
            <button className="create-trip-form__submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : isEdit ? "Save changes →" : "Create Trip →"}</button>
          </div>
        </form>

        <aside className="create-trip-preview"><img className="create-trip-preview__image" src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=85" alt="" /><div className="create-trip-preview__body"><h2>{trip.tripName || "Your next story"}</h2><p>{trip.destination || "A beautiful destination"}</p><p>{trip.startDate || "Start date"} {trip.endDate ? `→ ${trip.endDate}` : "→ End date"}</p><div className="create-trip-preview__note">A new story is waiting to be written.</div></div></aside>
      </div>
    </main>
  );
}

export default CreateTrip;
