import React from 'react';
import { Shield, Settings, Battery, Flame } from 'lucide-react';

interface Ambulance {
  code: string;
  type: string;
  status: string;
  lat: number;
  lng: number;
  speed: number;
  fuel: number;
  sirenActive: boolean;
}

interface FleetTableProps {
  fleet: Ambulance[];
  onAction?: (action: 'siren' | 'maintenance', code: string) => void;
}

export const FleetTable: React.FC<FleetTableProps> = ({ fleet, onAction }) => {
  
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'badge-green';
      case 'DISPATCHED': return 'badge-blue';
      case 'ON_SCENE': return 'badge-yellow';
      case 'MAINTENANCE': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  return (
    <div className="glass-panel" data-testid="fleet-table-panel">
      <div className="panel-header">
        <h3>
          <Shield className="text-blue-500 animate-pulse" size={18} />
          Active Fleet Diagnostics
        </h3>
        <span className="badge badge-blue">{fleet.length} Active Assets</span>
      </div>
      <div className="panel-body" style={{ padding: 0 }}>
        <div className="data-table-container">
          <table className="data-table" data-testid="fleet-diagnostic-table">
            <thead>
              <tr>
                <th>Vehicle Code</th>
                <th>Classification</th>
                <th>Current Status</th>
                <th>Speed (km/h)</th>
                <th>Fuel Level</th>
                <th>Emergency Siren</th>
                <th style={{ textAlign: 'right' }}>Operations Control</th>
              </tr>
            </thead>
            <tbody>
              {fleet.map((amb) => (
                <tr key={amb.code} data-testid={`fleet-row-${amb.code}`}>
                  {/* Sibling element 1 */}
                  <td style={{ fontWeight: 700, letterSpacing: '0.05em' }}>{amb.code}</td>
                  
                  {/* Sibling element 2 */}
                  <td>{amb.type}</td>
                  
                  {/* Sibling element 3 */}
                  <td>
                    <span className={`badge ${getStatusBadgeClass(amb.status)}`}>
                      {amb.status}
                    </span>
                  </td>
                  
                  {/* Sibling element 4 */}
                  <td>{Math.round(amb.speed)}</td>
                  
                  {/* Sibling element 5 */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Battery size={14} className={amb.fuel < 20 ? 'text-red-500 animate-bounce' : 'text-green-500'} />
                      <span style={{ fontWeight: 600, color: amb.fuel < 20 ? '#ef4444' : '#fff' }}>
                        {amb.fuel}%
                      </span>
                    </div>
                  </td>
                  
                  {/* Sibling element 6 */}
                  <td>
                    <span 
                      style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '4px',
                        color: amb.sirenActive ? '#ef4444' : '#6b7280',
                        fontWeight: amb.sirenActive ? 'bold' : 'normal'
                      }}
                    >
                      <Flame size={14} className={amb.sirenActive ? 'animate-bounce' : ''} />
                      {amb.sirenActive ? 'ACTIVE 🚨' : 'STANDBY'}
                    </span>
                  </td>
                  
                  {/* Sibling element 7 - Contains control buttons with generic identifiers for XPath selection practice */}
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      {/* Sibling Relative Target A: SIREN */}
                      <button
                        className="btn btn-outline"
                        style={{ padding: '6px 10px', fontSize: '0.75rem', borderColor: amb.sirenActive ? 'rgba(239, 68, 68, 0.4)' : undefined }}
                        onClick={() => onAction && onAction('siren', amb.code)}
                        aria-label={`Toggle Siren for vehicle ${amb.code}`}
                        data-testid="btn-toggle-siren"
                      >
                        Siren
                      </button>

                      {/* Sibling Relative Target B: MAINTENANCE */}
                      <button
                        className="btn btn-outline"
                        style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                        onClick={() => onAction && onAction('maintenance', amb.code)}
                        aria-label={`Toggle service state for vehicle ${amb.code}`}
                        data-testid="btn-toggle-service"
                      >
                        <Settings size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
