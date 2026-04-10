export function FormPanel({ eyebrow, title, description, children }) {
  return (
    <section className="panel">
      <div className="panel-header compact">
        <div>
          <p className="panel-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="panel-description">{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export function ListPanel({ eyebrow, title, emptyMessage, children }) {
  return (
    <section className="panel">
      <div className="panel-header compact">
        <div>
          <p className="panel-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
      </div>
      <div className="list-stack">
        {children.length > 0 ? children : <p className="empty-state">{emptyMessage}</p>}
      </div>
    </section>
  )
}

export function DetailPanel({ eyebrow, title, description, actions, children }) {
  return (
    <section className="panel detail-panel">
      <div className="panel-header">
        <div>
          <p className="panel-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="panel-description">{description}</p>
        </div>
        {actions ? <div className="panel-actions">{actions}</div> : null}
      </div>
      <div className="detail-stack">{children}</div>
    </section>
  )
}

export function DetailGrid({ items }) {
  return (
    <div className="detail-grid">
      {items.map(([label, value]) => (
        <div key={label} className="detail-cell">
          <span className="detail-label">{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

export function DescriptionBlock({ title, content }) {
  return (
    <section className="description-block">
      <span className="detail-label">{title}</span>
      <p>{content}</p>
    </section>
  )
}

export function MiniList({ title, emptyMessage, items }) {
  return (
    <section className="mini-list">
      <div className="mini-list-header">
        <span className="detail-label">{title}</span>
      </div>
      {items.length > 0 ? (
        <div className="mini-list-stack">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              className="mini-list-item"
              onClick={item.onClick}
            >
              <strong>{item.label}</strong>
              <span>{item.meta}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-state">{emptyMessage}</p>
      )}
    </section>
  )
}
