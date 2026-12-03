export default function WindowPanel({ title, children, className = '' }) {
  return (
    <div className={`window ${className}`}>
      <div className="window-title">
        <span>{title}</span>
        <span className="window-buttons" aria-hidden="true">
          <i /><i /><i />
        </span>
      </div>
      <div className="window-body">{children}</div>
    </div>
  );
}