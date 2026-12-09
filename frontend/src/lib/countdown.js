const DAY = 86400000;
const startOfDay = (value) => new Date(`${value}T00:00:00`);
const today = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * Friendly countdown for a trip: { kind: "upcoming" | "ongoing" | "done", label, days }
 * e.g. "12 days to go", "Day 3 of 6", "Ended 5 days ago".
 */
export function tripCountdown(trip) {
  if (!trip?.startDate || !trip?.endDate) return null;
  const start = startOfDay(trip.startDate);
  const end = startOfDay(trip.endDate);
  const now = today();

  if (now < start) {
    const days = Math.round((start - now) / DAY);
    const label = days === 1 ? "Tomorrow! ✈" : `${days} days to go`;
    return { kind: "upcoming", days, label };
  }
  if (now > end) {
    const days = Math.round((now - end) / DAY);
    return { kind: "done", days, label: days === 1 ? "Ended yesterday" : `Ended ${days} days ago` };
  }
  const total = Math.round((end - start) / DAY) + 1;
  const day = Math.round((now - start) / DAY) + 1;
  return { kind: "ongoing", days: 0, label: day === 1 && total === 1 ? "Today! ✨" : `Day ${day} of ${total} ✨` };
}
