import { useState, useEffect } from 'react'
import { getPolicies, getContacts, createContact, getPendingContacts } from '../services/api'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const CHANNELS = ['llamada', 'whatsapp', 'email', 'visita']
const RESULTS  = ['interesado', 'no_contesta', 'pendiente', 'renovo', 'declino']
const RESULT_LABEL = { interesado: 'Interesado', no_contesta: 'No contesta', pendiente: 'Pendiente', renovo: 'Renovó', declino: 'Declinó' }
const RESULT_COLOR = { interesado: 'var(--active)', no_contesta: 'var(--muted)', pendiente: 'var(--expiring)', renovo: 'var(--renewed)', declino: 'var(--window)' }

const EMPTY = { policy_id: '', channel: 'llamada', result: 'pendiente', notes: '' }

export default function Contacts() {
  const [policies,  setPolicies]  = useState([])
  const [history,   setHistory]   = useState([])
  const [pending,   setPending]   = useState([])
  const [selected,  setSelected]  = useState(null)
  const [modal,     setModal]     = useState(false)
  const [form,      setForm]      = useState(EMPTY)
  const [error,     setError]     = useState('')
  const [saving,    setSaving]    = useState(false)
  const [tab,       setTab]       = useState('pending')  // 'pending' | 'history'

  useEffect(() => {
    getPolicies().then((r) => setPolicies(r.data))
    getPendingContacts().then((r) => setPending(r.data))
  }, [])

  const loadHistory = async (policyId) => {
    const res = await getContacts(policyId)
    setHistory(res.data)
  }

  const handlePolicyChange = (e) => {
    const id = e.target.value
    setForm({ ...form, policy_id: id })
    if (id) {
      setSelected(policies.find((p) => p.id === Number(id)))
      loadHistory(id)
    }
  }

  const handleSave = async () => {
    setSaving(true); setError('')
    try {
      await createContact({ ...form, policy_id: Number(form.policy_id) })
      if (form.policy_id) await loadHistory(form.policy_id)
      getPendingContacts().then((r) => setPending(r.data))
      setModal(false)
      setForm(EMPTY)
    } catch (e) { setError(e.response?.data?.detail || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const f = (field) => ({ value: form[field], onChange: (e) => setForm({ ...form, [field]: e.target.value }) })

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h2 className="page-title">Gestiones</h2>
          <p className="page-subtitle">Historial de contactos por póliza</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setError(''); setModal(true) }}>
          + Registrar gestión
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 mb-20">
        <button
          className={`btn btn-sm ${tab === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('pending')}
        >
          Pendientes ({pending.length})
        </button>
        <button
          className={`btn btn-sm ${tab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('history')}
        >
          Historial por póliza
        </button>
      </div>

      {/* Gestiones pendientes */}
      {tab === 'pending' && (
        pending.length === 0 ? (
          <div className="empty-state">Sin gestiones pendientes</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Póliza ID</th>
                  <th>Canal</th>
                  <th>Resultado</th>
                  <th>Notas</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>#{c.policy_id}</td>
                    <td style={{ textTransform: 'capitalize' }}>{c.channel}</td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 500, color: RESULT_COLOR[c.result] }}>
                        {RESULT_LABEL[c.result]}
                      </span>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 12 }}>{c.notes || '—'}</td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>
                      {new Date(c.contacted_at).toLocaleDateString('es-CO')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Historial por póliza */}
      {tab === 'history' && (
        <>
          <div className="mb-20">
            <select
              value={form.policy_id}
              onChange={handlePolicyChange}
              style={{ maxWidth: 400 }}
            >
              <option value="">Seleccionar póliza...</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.policy_number} — {p.policy_type} — {p.insurer}
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{selected.policy_number}</span>
              <StatusBadge status={selected.status} />
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Vence: {selected.expiry_date}</span>
            </div>
          )}

          {history.length === 0 && form.policy_id ? (
            <div className="empty-state">Sin gestiones registradas para esta póliza</div>
          ) : history.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Canal</th>
                    <th>Resultado</th>
                    <th>Notas</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((c) => (
                    <tr key={c.id}>
                      <td style={{ textTransform: 'capitalize' }}>{c.channel}</td>
                      <td>
                        <span style={{ fontSize: 12, fontWeight: 500, color: RESULT_COLOR[c.result] }}>
                          {RESULT_LABEL[c.result]}
                        </span>
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>{c.notes || '—'}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>
                        {new Date(c.contacted_at).toLocaleString('es-CO')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">Selecciona una póliza para ver su historial</div>
          )}
        </>
      )}

      {/* Modal nueva gestión */}
      {modal && (
        <Modal
          title="Registrar gestión"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </>
          }
        >
          {error && <div className="error-msg">{error}</div>}
          <div className="form-group">
            <label>Póliza *</label>
            <select value={form.policy_id} onChange={handlePolicyChange}>
              <option value="">Seleccionar...</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>{p.policy_number} — {p.policy_type}</option>
              ))}
            </select>
          </div>
          <div className="two-col">
            <div className="form-group">
              <label>Canal *</label>
              <select {...f('channel')}>
                {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Resultado *</label>
              <select {...f('result')}>
                {RESULTS.map((r) => <option key={r} value={r}>{RESULT_LABEL[r]}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Notas</label>
            <textarea {...f('notes')} placeholder="Qué le ofreciste, qué dijo, próximo paso..." />
          </div>
        </Modal>
      )}
    </div>
  )
}
