export default function Button({ children, icon: Icon, variant = 'primary', type = 'button', className = '', ...props }) {
  return (
    <button type={type} className={`button button-${variant} ${className}`} {...props}>
      {Icon && <Icon size={18} aria-hidden="true" />}
      <span>{children}</span>
    </button>
  )
}
