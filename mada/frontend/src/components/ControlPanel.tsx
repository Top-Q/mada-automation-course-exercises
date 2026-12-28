import React, { useState } from 'react';
import { AlertCircle, Plus, Send, CheckCircle2, UserCheck, X } from 'lucide-react';

interface Ambulance {
  code: string;
  type: string;
  status: string;
}

interface Incident {
  id: number;
  title: string;
  description: string;
  priority: string;
  status: string;
  lat: number;
  lng: number;
  ambulanceCode: string | null;
}

interface ControlPanelProps {
  incidents: Incident[];
  fleet: Ambulance[];
  onCreateIncident: (title: string, priority: string, description: string) => void;
  onDispatchVehicle: (ambulanceCode: string, incidentId: number) => void;
  onResolveIncident: (incidentId: number) => void;
  selectedIncidentFromMap?: Incident | null;
  onClearSelectedMapIncident?: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  incidents,
  fleet,
  onCreateIncident,
  onDispatchVehicle,
  onResolveIncident,
  selectedIncidentFromMap,
  onClearSelectedMapIncident,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState('HIGH');
  const [newDesc, setNewDesc] = useState('');

  const [activeIncidentForDispatch, setActiveIncidentForDispatch] = useState<Incident | null>(null);
  const [selectedAmbulance, setSelectedAmbulance] = useState('');

  // Handle opening dispatch directly
  const openDispatch = (incident: Incident) => {
    setActiveIncidentForDispatch(incident);
    const firstAvailable = fleet.find((amb) => amb.status === 'AVAILABLE');
    setSelectedAmbulance(firstAvailable ? firstAvailable.code : '');
    setShowDispatchModal(true);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return '#ef4444';
      case 'HIGH': return '#f59e0b';
      case 'MEDIUM': return '#3b82f6';
      default: return '#10b981';
    }
  };

  return (
    <div className="glass-panel" data-testid="incidents-panel">
      <div className="panel-header">
        <h3>
          <AlertCircle className="text-red-500 animate-bounce" size={18} />
          Emergency Incidents Queue
        </h3>
        <button
          className="btn btn-primary btn-outline"
          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          onClick={() => setShowAddModal(true)}
          role="button"
          aria-label="Create new emergency incident"
          data-testid="btn-spawn-incident-trigger"
        >
          <Plus size={14} />
          New Call
        </button>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Map selection quick info (ARIA role alert representation) */}
        {selectedIncidentFromMap && (
          <div 
            role="alert" 
            aria-live="polite"
            style={{ 
              background: 'rgba(59, 130, 246, 0.1)', 
              border: '1px solid rgba(59, 130, 246, 0.3)', 
              borderRadius: '12px', 
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
            data-testid="map-selection-alert-banner"
          >
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#60a5fa', fontWeight: 'bold' }}>Map Selection Active</span>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold', margin: '2px 0' }}>{selectedIncidentFromMap.title}</h4>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {selectedIncidentFromMap.status === 'REPORTED' && (
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                  onClick={() => openDispatch(selectedIncidentFromMap)}
                >
                  Dispatch
                </button>
              )}
              <button 
                onClick={onClearSelectedMapIncident} 
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
                aria-label="Clear map selection"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Incidents Loop */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', flex: 1 }} role="log" aria-label="Live emergencies queue feed">
          {incidents.filter(inc => inc.status !== 'RESOLVED').length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: '#6b7280' }}>
              <CheckCircle2 size={32} style={{ color: '#10b981', marginBottom: '8px', margin: '0 auto' }} />
              <p style={{ fontSize: '0.9rem' }}>All emergency incident queues clear.</p>
            </div>
          ) : (
            incidents.filter(inc => inc.status !== 'RESOLVED').map((inc) => (
              <div
                key={inc.id}
                role="status"
                aria-live="polite"
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderLeft: `4px solid ${getPriorityColor(inc.priority)}`,
                  borderTop: '1px solid var(--glass-border)',
                  borderRight: '1px solid var(--glass-border)',
                  borderBottom: '1px solid var(--glass-border)',
                  borderRadius: '12px',
                  padding: '16px',
                  position: 'relative',
                }}
                data-testid={`incident-card-${inc.id}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{inc.title}</h4>
                  <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>ID: #{inc.id}</span>
                </div>
                
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', marginBottom: '12px', lineHeight: '1.4' }}>
                  {inc.description}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="badge badge-red" style={{ background: 'rgba(239,68,68,0.05)', color: getPriorityColor(inc.priority), border: `1px solid ${getPriorityColor(inc.priority)}22` }}>
                      {inc.priority}
                    </span>
                    <span className="badge badge-gray">{inc.status}</span>
                  </div>

                  {/* Actions buttons showcasing ARIA selection targets */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {inc.status === 'REPORTED' ? (
                      <button
                        className="btn btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                        onClick={() => openDispatch(inc)}
                        role="button"
                        aria-label={`Dispatch emergency responder to incident ${inc.title}`}
                        data-testid={`btn-dispatch-incident-${inc.id}`}
                      >
                        <Send size={12} />
                        Dispatch
                      </button>
                    ) : (
                      <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', color: '#60a5fa', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <UserCheck size={12} />
                          {inc.ambulanceCode}
                        </span>
                        <button
                          className="btn btn-success"
                          style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                          onClick={() => onResolveIncident(inc.id)}
                          role="button"
                          aria-label={`Resolve incident ${inc.title} and release vehicle`}
                          data-testid={`btn-resolve-incident-${inc.id}`}
                        >
                          Resolve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CREATE EMERGENCY CALL MODAL (ARIA Dialog Landmark) */}
      {showAddModal && (
        <div className="modal-overlay" role="presentation">
          <div 
            className="modal-content" 
            role="dialog" 
            aria-modal="true" 
            aria-labelledby="create-incident-title"
            data-testid="create-incident-modal"
          >
            <div className="modal-header">
              <h3 id="create-incident-title">Emergency Intake Form</h3>
              <button 
                onClick={() => setShowAddModal(false)} 
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
                aria-label="Close intake form modal"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <form role="form" onSubmit={(e) => {
                e.preventDefault();
                onCreateIncident(newTitle, newPriority, newDesc);
                setShowAddModal(false);
                setNewTitle('');
                setNewDesc('');
              }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="incident-title-input">Emergency Title</label>
                  <input
                    id="incident-title-input"
                    className="form-input"
                    placeholder="e.g. Cardiopulmonary Arrest"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    aria-required="true"
                    data-testid="input-incident-title"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="incident-priority-select">Triage Priority</label>
                  <select
                    id="incident-priority-select"
                    className="form-select"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    role="combobox"
                    aria-required="true"
                    data-testid="select-incident-priority"
                  >
                    <option value="LOW">LOW (Green Code)</option>
                    <option value="MEDIUM">MEDIUM (Yellow Code)</option>
                    <option value="HIGH">HIGH (Red Code)</option>
                    <option value="CRITICAL">CRITICAL (Orange Code)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="incident-desc-textarea">Dispatcher Intake Notes</label>
                  <textarea
                    id="incident-desc-textarea"
                    className="form-input"
                    style={{ minHeight: '80px', resize: 'vertical' }}
                    placeholder="Provide incident specifics, address or landmarks..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    data-testid="input-incident-description"
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                  <button 
                    type="button" 
                    className="btn btn-outline" 
                    onClick={() => setShowAddModal(false)}
                    role="button"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    role="button"
                    data-testid="btn-submit-incident"
                  >
                    Intake Call
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DISPATCH AMBULANCE MODAL (ARIA Dialog Landmark) */}
      {showDispatchModal && activeIncidentForDispatch && (
        <div className="modal-overlay" role="presentation">
          <div 
            className="modal-content" 
            role="dialog" 
            aria-modal="true" 
            aria-labelledby="dispatch-modal-title"
            data-testid="dispatch-ambulance-modal"
          >
            <div className="modal-header">
              <h3 id="dispatch-modal-title">Select Response Asset</h3>
              <button 
                onClick={() => setShowDispatchModal(false)} 
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
                aria-label="Close dispatch overlay"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Target Call:</span>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 'bold' }}>{activeIncidentForDispatch.title}</h4>
                <p style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: '4px' }}>{activeIncidentForDispatch.description}</p>
              </div>

              <form role="form" onSubmit={(e) => {
                e.preventDefault();
                if (selectedAmbulance) {
                  onDispatchVehicle(selectedAmbulance, activeIncidentForDispatch.id);
                  setShowDispatchModal(false);
                }
              }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="ambulance-select">Available Emergency Units</label>
                  <select
                    id="ambulance-select"
                    className="form-select"
                    value={selectedAmbulance}
                    onChange={(e) => setSelectedAmbulance(e.target.value)}
                    role="combobox"
                    aria-required="true"
                    data-testid="select-ambulance-vehicle"
                  >
                    <option value="">-- Choose Emergency Vehicle --</option>
                    {fleet.filter(amb => amb.status === 'AVAILABLE').map((amb) => (
                      <option key={amb.code} value={amb.code}>
                        {amb.code} [${amb.type}] - Ready
                      </option>
                    ))}
                    {fleet.filter(amb => amb.status === 'AVAILABLE').length === 0 && (
                      <option disabled value="">⚠️ NO UNITS CURRENTLY AVAILABLE</option>
                    )}
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                  <button 
                    type="button" 
                    className="btn btn-outline" 
                    onClick={() => setShowDispatchModal(false)}
                    role="button"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={!selectedAmbulance}
                    role="button"
                    data-testid="btn-confirm-dispatch"
                  >
                    Authorize Dispatch
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
