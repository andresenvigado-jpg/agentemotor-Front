import { useState, useEffect } from 'react'
import { getDashboardStats, getWeeklySummary } from '../services/api'
import StatusBadge from '../components/StatusBadge'

function StatCard({ label, value, color }) {
  return (
    <div className="card">
      <div className="card-title">{label}</div>
      <div className="card-value" style={{ color: color || 'var(--text)' }}>{value}</div>
    </div>
  )
}

function PolicyRow({ item }) {
  const { policy, client } = item
  const daysLeft = policy.days_to_expiry
  const isWindow = policy.status === 'in_renewal_window'
  return (
    <tr>
      <td>
        <div style={{ fontWeight: 500 }}>{client.full_name}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{client.phone}</div>
      </td>
      <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{policy.policy_number}</td>
      <td style={{ textTransform: 'capitalize' }}>{policy.policy_type}</td>
      <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{policy.expiry_date}</td>
      <td>
        <span style={{
          fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600,
          color: isWindow ? 'var(--window)' : 'var(--expiring)'
        }}>
          {isWindow ? `${Math.abs(daysLeft)}d vencida` : `${daysLeft}d`}
        </span>
      </td>
      <td><StatusBadge status={policy.status} /></td>
    </tr>
  )
}

export default function Dashboard() {
  const [stats,   setStats]   = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getDashboardStats(), getWeeklySummary()])
      .then(([s, w]) => { setStats(s.data); setSummary(w.data) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading">Cargando...</div>

  const allCritical = [
    ...(summary?.critical || []),
    ...(summary?.urgent   || []),
    ...(summary?.upcoming || []),
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Dashboard</h2>
        <p className="page-subtitle">Resumen del portafolio — {new Date().toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Clientes"        value={stats?.total_clients   ?? 0} />
        <StatCard label="Pólizas activas" value={stats?.active          ?? 0} color="var(--active)" />
        <StatCard label="En ventana"      value={stats?.in_renewal_window ?? 0} color="var(--window)" />
        <StatCard label="Conversión"      value={`${stats?.conversion_rate ?? 0}%`} />
      </div>

      {/* Alertas del día */}
      {summary?.total_critical > 0 && (
        <div style={{ background: '#FDECEA', border: '1px solid #F5C6C6', borderRadius: 'var(--radius)', padding: '12px 16px', marginBottom: 20 }}>
          <strong style={{ color: 'var(--window)', fontSize: 13 }}>
            ⚠ {summary.total_critical} póliza{summary.total_critical > 1 ? 's' : ''} en ventana de renovación
          </strong>
          <span style={{ color: 'var(--window)', fontSize: 12, marginLeft: 8 }}>
            — actuar antes de que venzan los 30 días
          </span>
        </div>
      )}

      {/* Resumen semanal por grupo */}
      {[
        { key: 'critical', label: 'En ventana crítica', dot: 'dot-window',    items: summary?.critical  },
        { key: 'urgent',   label: 'Urgentes (esta semana)', dot: 'dot-expiring', items: summary?.urgent    },
        { key: 'upcoming', label: 'Próximas (este mes)',    dot: 'dot-upcoming', items: summary?.upcoming  },
      ].map(({ key, label, dot, items }) => items?.length > 0 && (
        <div key={key} className="mb-28">
          <div className="section-title">
            <span className={`dot ${dot}`} />
            {label}
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>
              {items.length} póliza{items.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Póliza</th>
                  <th>Tipo</th>
                  <th>Vencimiento</th>
                  <th>Días</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => <PolicyRow key={item.policy.id} item={item} />)}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {allCritical.length === 0 && (
        <div className="empty-state">
          Sin pólizas urgentes por el momento
        </div>
      )}
    </div>
  )
}
