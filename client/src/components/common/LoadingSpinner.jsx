const LoadingSpinner = ({ text = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="loader-overlay">
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" />
          <p className="loader-text">{text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-center" style={{ padding: '60px 24px', flexDirection: 'column', gap: 12 }}>
      <div className="spinner" />
      <p className="loader-text">{text}</p>
    </div>
  );
};

export default LoadingSpinner;
