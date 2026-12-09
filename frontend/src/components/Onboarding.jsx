import { useState } from "react";

const STEPS = [
  { emoji: "✈️", title: "Plan your trips", text: "Create a trip, build the itinerary day by day, plan outfits and keep a packing list." },
  { emoji: "📖", title: "Write your story", text: "Journal how you felt, track your moods and keep a bucket list of dream destinations." },
  { emoji: "📸", title: "Keep the memories", text: "Pin photos as polaroids with stickers, filters and a heart for your favourites." },
];

const seen = () => {
  try {
    return localStorage.getItem("tt-onboarded") === "yes";
  } catch {
    return true;
  }
};

/** Three-step welcome shown once on the first visit. */
function Onboarding() {
  const [open, setOpen] = useState(() => !seen());
  const [step, setStep] = useState(0);
  if (!open) return null;

  const finish = () => {
    try {
      localStorage.setItem("tt-onboarded", "yes");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-label="Welcome to TripTales">
      <div className="onboarding-card">
        <button className="onboarding-skip" type="button" onClick={finish}>Skip</button>
        <span className="onboarding-emoji" aria-hidden="true">{current.emoji}</span>
        <h2>{step === 0 ? "Welcome to TripTales ♡" : current.title}</h2>
        {step === 0 && <h3>{current.title}</h3>}
        <p>{current.text}</p>
        <div className="onboarding-dots" aria-hidden="true">
          {STEPS.map((s, i) => <span key={s.title} className={i === step ? "active" : ""} />)}
        </div>
        <button className="primary-button" type="button" onClick={last ? finish : () => setStep(step + 1)} autoFocus>
          {last ? "Let's go! 🎀" : "Next →"}
        </button>
      </div>
    </div>
  );
}

export default Onboarding;
