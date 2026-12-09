// Same-origin by default: in production the Spring Boot app serves both the UI and /api,
// in development Vite proxies /api to localhost:8080 (see vite.config.js).
// Set VITE_API_URL only if the API is hosted on a different domain.
const API_BASE_URL = (import.meta.env.VITE_API_URL || "") + "/api";

async function request(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    throw new Error("Can't reach the server. Check your connection and try again.", { cause: networkError });
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(message);
  }

  return response.status === 204 ? null : response.json();
}

/** Builds ?a=1&b=2, skipping empty / "all" values. */
function query(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (text && text.toLowerCase() !== "all") search.set(key, text);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

// ---- Trips ----
export const getTrips = (filters, signal) => request(`/trips${query(filters)}`, { signal });
export const getTripById = (id, signal) => request(`/trips/${id}`, { signal });
export const createTrip = (trip) => request("/trips", { method: "POST", body: trip });
export const updateTrip = (id, trip) => request(`/trips/${id}`, { method: "PUT", body: trip });
export const deleteTrip = (id) => request(`/trips/${id}`, { method: "DELETE" });

// ---- Itinerary ----
export const getItineraryItems = (tripId, signal) => request(`/trips/${tripId}/itinerary`, { signal });
export const createItineraryItem = (tripId, item) =>
  request(`/trips/${tripId}/itinerary`, { method: "POST", body: item });
export const deleteItineraryItem = (tripId, id) =>
  request(`/trips/${tripId}/itinerary/${id}`, { method: "DELETE" });

// ---- Expenses ----
export const getExpenses = (tripId, signal) => request(`/trips/${tripId}/expenses`, { signal });
export const createExpense = (tripId, expense) =>
  request(`/trips/${tripId}/expenses`, { method: "POST", body: expense });
export const deleteExpense = (tripId, id) =>
  request(`/trips/${tripId}/expenses/${id}`, { method: "DELETE" });

// ---- Journal ----
export const getJournalEntries = (filters, signal) => request(`/journal${query(filters)}`, { signal });
export const createJournalEntry = (entry) => request("/journal", { method: "POST", body: entry });
export const deleteJournalEntry = (id) => request(`/journal/${id}`, { method: "DELETE" });

// ---- Memories ----
export const getMemories = (filters, signal) => request(`/memories${query(filters)}`, { signal });
export const createMemory = (memory) => request("/memories", { method: "POST", body: memory });
export const deleteMemory = (id) => request(`/memories/${id}`, { method: "DELETE" });

// ---- Timeline ----
export const getTimelineEvents = (filters, signal) => request(`/timeline${query(filters)}`, { signal });
export const deleteTimelineEvent = (type, id) => request(`/timeline/${type}/${id}`, { method: "DELETE" });

// ---- Favourites ----
export const setTripFavorite = (id, favorite) =>
  request(`/trips/${id}/favorite`, { method: "PATCH", body: { favorite } });
export const setMemoryFavorite = (id, favorite) =>
  request(`/memories/${id}/favorite`, { method: "PATCH", body: { favorite } });

// ---- Packing list ----
export const getPackingItems = (tripId, signal) => request(`/trips/${tripId}/packing`, { signal });
export const addPackingItem = (tripId, item) =>
  request(`/trips/${tripId}/packing`, { method: "POST", body: item });
export const setPackingItemPacked = (tripId, id, packed) =>
  request(`/trips/${tripId}/packing/${id}`, { method: "PATCH", body: { packed } });
export const deletePackingItem = (tripId, id) =>
  request(`/trips/${tripId}/packing/${id}`, { method: "DELETE" });

// ---- Outfit planner (one per trip day) ----
export const getOutfits = (tripId, signal) => request(`/trips/${tripId}/outfits`, { signal });
export const saveOutfit = (tripId, day, outfit) =>
  request(`/trips/${tripId}/outfits/${day}`, { method: "PUT", body: outfit });
export const deleteOutfit = (tripId, day) =>
  request(`/trips/${tripId}/outfits/${day}`, { method: "DELETE" });

// ---- Wishlist ----
export const getWishlist = (filters, signal) => request(`/wishlist${query(filters)}`, { signal });
export const addWishlistItem = (item) => request("/wishlist", { method: "POST", body: item });
export const setWishlistDone = (id, done) => request(`/wishlist/${id}`, { method: "PATCH", body: { done } });
export const deleteWishlistItem = (id) => request(`/wishlist/${id}`, { method: "DELETE" });
