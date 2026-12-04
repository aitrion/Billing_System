export default function Input({ label, error, ...props }) {
  const id = props.id || props.name;
  return (
    <div className="field">
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  )
}
