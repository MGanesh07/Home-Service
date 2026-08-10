import { useEffect, useState } from 'react';

const SearchingScreen = ({ service, retryCount, onCancel }) => {
  const [seconds, setSeconds] = useState(30);

  useEffect(() => {
    setSeconds(30);
    const interval = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) { clearInterval(interval); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [retryCount]);

  const progress = ((30 - seconds) / 30) * 100;

  return (
    <div className="searching-screen">
      <div className="searching-animation">
        <div className="searching-pulse" />
        <div className="searching-pulse" />
        <div className="searching-pulse" />
        <div className="searching-icon">{service?.icon || '🔧'}</div>
      </div>

      <h2 className="searching-title">Finding Professionals…</h2>
      <p className="searching-subtitle">
        We're connecting you with the best{' '}
        <strong>{service?.category || 'service'}</strong> experts near you.
      </p>

      <div className="searching-dots" style={{ margin: '20px 0' }}>
        <span /><span /><span />
      </div>

      {retryCount > 0 && (
        <div className="searching-retry">
          🔄 Retry {retryCount}/2 — Expanding search radius…
        </div>
      )}

      <div className="searching-timer">
        Searching… {seconds}s
        <div style={{ marginTop: 8, width: 200, height: 4, background: 'var(--border)', borderRadius: 99, overflow: 'hidden', margin: '8px auto 0' }}>
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'var(--primary)',
              borderRadius: 99,
              transition: 'width 1s linear',
            }}
          />
        </div>
      </div>

      <div style={{ marginTop: 20, padding: '12px 20px', background: 'var(--primary-light)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--text-secondary)', maxWidth: 300, textAlign: 'center' }}>
        <strong>{service?.name}</strong>
        <br />
        ₹{service?.basePrice} starting price
      </div>

      <button
        className="btn btn-outline btn-sm"
        style={{ marginTop: 24 }}
        onClick={onCancel}
      >
        Cancel Search
      </button>
    </div>
  );
};

export default SearchingScreen;
