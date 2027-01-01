export function Card({ title, variant = 'default', className = '', children }) {
  const variantClass = variant === 'accent' ? 'card-accent' : '';

  return (
    <section className={`card ${variantClass} ${className}`.trim()}>
      {title && (
        <div className="card-header">
          <h2 className="card-title">{title}</h2>
        </div>
      )}
      {children}
    </section>
  );
}
