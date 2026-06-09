const MAP = {
  active:              { cls: 'badge-active',   label: 'Vigente' },
  expiring_soon:       { cls: 'badge-expiring', label: 'Por vencer' },
  in_renewal_window:   { cls: 'badge-window',   label: 'En ventana' },
  lost:                { cls: 'badge-lost',     label: 'Perdida' },
  renewed:             { cls: 'badge-renewed',  label: 'Renovada' },
}

export default function StatusBadge({ status }) {
  const { cls, label } = MAP[status] || { cls: 'badge-lost', label: status }
  return <span className={`badge ${cls}`}>{label}</span>
}
