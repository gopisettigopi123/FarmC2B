import './StarRating.css';

const StarRating = ({ rating = 0, onRate, size = 'md', interactive = false }) => {
  const stars = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className={`star-rating star-rating-${size} ${interactive ? 'interactive' : ''}`}>
      {stars.map((s) => (
        <button
          key={s}
          className={`star-btn ${s <= rating ? 'filled' : 'empty'}`}
          onClick={() => interactive && onRate && onRate(s)}
          type="button"
          disabled={!interactive}
        >
          ★
        </button>
      ))}
    </div>
  );
};

export default StarRating;
