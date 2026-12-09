/** Heart toggle used on trips and memories. Stops the click so it doesn't open the card. */
function FavoriteButton({ active, onToggle, label = "Favourite", className = "" }) {
  return (
    <button
      type="button"
      className={`heart-button ${active ? "heart-button--on" : ""} ${className}`}
      aria-pressed={active}
      aria-label={active ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
    >
      {active ? "♥" : "♡"}
    </button>
  );
}

export default FavoriteButton;
