import React, { useState } from 'react';
import { BookOpen, AlertTriangle, Play, RefreshCw, Layers, Terminal } from 'lucide-react';

interface QAConfig {
  dbDelayMs: number;
  dbErrorActive: boolean;
  mqErrorActive: boolean;
}

interface QAPortalProps {
  config: QAConfig;
  onUpdateConfig: (newConfig: Partial<QAConfig>) => void;
  onResetDatabase: () => void;
  inspectorActive: boolean;
  onToggleInspector: (active: boolean) => void;
}

export const QAPortal: React.FC<QAPortalProps> = ({
  config,
  onUpdateConfig,
  onResetDatabase,
  inspectorActive,
  onToggleInspector,
}) => {
  const [activeTab, setActiveTab] = useState<'EXPLAINER' | 'CHAOS' | 'UDP_GUIDE'>('EXPLAINER');

  return (
    <div className="glass-panel" data-testid="qa-portal-panel">
      <div className="panel-header">
        <h3>
          <BookOpen className="text-purple-400" size={18} />
          QA Integration Training Center
        </h3>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className={`btn ${inspectorActive ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => onToggleInspector(!inspectorActive)}
            aria-label="Toggle element locator inspector tool"
            data-testid="btn-toggle-inspector-tool"
          >
            <Layers size={12} className={inspectorActive ? 'animate-pulse' : ''} />
            {inspectorActive ? 'Inspector: ON 🎯' : 'Inspector Mode'}
          </button>
        </div>
      </div>

      <div style={{ padding: '12px 24px', background: 'rgba(0, 0, 0, 0.2)', borderBottom: '1px solid var(--glass-border)', display: 'flex', gap: '12px' }}>
        <button
          className="btn btn-outline"
          style={{ padding: '4px 10px', fontSize: '0.7rem', borderColor: activeTab === 'EXPLAINER' ? 'rgba(59, 130, 246, 0.4)' : 'transparent', color: activeTab === 'EXPLAINER' ? '#60a5fa' : '#94a3b8' }}
          onClick={() => setActiveTab('EXPLAINER')}
          data-testid="tab-explainers"
        >
          Locator Strategies
        </button>
        <button
          className="btn btn-outline"
          style={{ padding: '4px 10px', fontSize: '0.7rem', borderColor: activeTab === 'UDP_GUIDE' ? 'rgba(59, 130, 246, 0.4)' : 'transparent', color: activeTab === 'UDP_GUIDE' ? '#60a5fa' : '#94a3b8' }}
          onClick={() => setActiveTab('UDP_GUIDE')}
          data-testid="tab-udp-guide"
        >
          UDP AVL Test Guide
        </button>
        <button
          className="btn btn-outline"
          style={{ padding: '4px 10px', fontSize: '0.7rem', borderColor: activeTab === 'CHAOS' ? 'rgba(59, 130, 246, 0.4)' : 'transparent', color: activeTab === 'CHAOS' ? '#60a5fa' : '#94a3b8' }}
          onClick={() => setActiveTab('CHAOS')}
          data-testid="tab-chaos-controls"
        >
          Sandbox Chaos Controls
        </button>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {activeTab === 'EXPLAINER' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }} data-testid="qa-explainers-view">
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ color: '#60a5fa', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '8px' }}>1. XPath Relative / Sibling Locators</h4>
              <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4', marginBottom: '10px' }}>
                On the <b>Fleet Table</b>, buttons like "Siren" and "Service" are structurally identical and reside in rows beside vehicle IDs. Simple static IDs do not exist on these cells.
              </p>
              <div style={{ background: '#070a13', border: '1px solid var(--glass-border)', padding: '12px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.75rem', color: '#34d399' }}>
                {`//tr[td[text()='AMB-102']]//button[@data-testid='btn-toggle-siren']`}
              </div>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '6px' }}>
                <b>Tip:</b> This selects the button inside the table row where a cell matches the specific vehicle code (e.g. <code>AMB-102</code>).
              </p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ color: '#a855f7', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '8px' }}>2. Semantic ARIA Roles (WAI-ARIA)</h4>
              <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4', marginBottom: '10px' }}>
                Modern frameworks (like Playwright) discourage brittle selectors. They advocate selecting elements by their explicit semantic <b>ARIA Roles</b>.
              </p>
              <div style={{ background: '#070a13', border: '1px solid var(--glass-border)', padding: '12px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.75rem', color: '#34d399', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>{`// Playwright getByRole selection style:`}</span>
                <span>{`await page.getByRole('dialog').getByRole('button', { name: 'Authorize Dispatch' }).click();`}</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '6px' }}>
                <b>Tip:</b> Interactive modals in this dashboard use <code>role="dialog"</code> and <code>aria-modal="true"</code> to support standard assistive technology query locators.
              </p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ color: '#10b981', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '8px' }}>3. Stable Test IDs (data-testid)</h4>
              <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4', marginBottom: '10px' }}>
                Leaflet map markers are rendered inside complex SVGs where class names shift. To test these, stable <b>data-testid</b> attributes are compiled directly into the HTML markers.
              </p>
              <div style={{ background: '#070a13', border: '1px solid var(--glass-border)', padding: '12px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.75rem', color: '#34d399' }}>
                {`page.locator('[data-testid="marker-vehicle-AMB-101"]')`}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'UDP_GUIDE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }} data-testid="qa-udp-guide-view">
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#3b82f6', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '8px' }}>
                <Terminal size={14} /> Send AVL Telemetry over UDP
              </h4>
              <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4', marginBottom: '10px' }}>
                The backend hosts a UDP datagram socket server on port <b>41234</b>. You can write scripts in Node or Python to broadcast coordinates and verify if the map updates.
              </p>
              
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}>Example Node.js Socket Script:</span>
              <pre style={{
                background: '#070a13',
                border: '1px solid var(--glass-border)',
                padding: '12px',
                borderRadius: '8px',
                fontFamily: 'monospace',
                fontSize: '0.7rem',
                color: '#34d399',
                overflowX: 'auto',
                marginTop: '4px'
              }}>
{`const dgram = require('dgram');
const client = dgram.createSocket('udp4');

// Format: VEHICLE_CODE,LATITUDE,LONGITUDE,SPEED,FUEL
const packet = "AMB-101,32.0792,34.7672,110,88";
const buffer = Buffer.from(packet);

client.send(buffer, 0, buffer.length, 41234, 'localhost', (err) => {
  console.log("AVL Telemetry datagram dispatched!");
  client.close();
});`}
              </pre>

              <div style={{ marginTop: '12px', background: 'rgba(59,130,246,0.05)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(59,130,246,0.1)' }}>
                <p style={{ fontSize: '0.75rem', color: '#e2e8f0' }}>
                  💡 <b>Automation Assertions Flow:</b> Pushing coordinates over UDP should update the vehicle's position. Validate by querying the REST API <code>GET /api/ambulances</code> or checking the Leaflet map's <code>data-testid="marker-vehicle-AMB-101"</code> lat/lng properties!
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'CHAOS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} data-testid="qa-chaos-view">
            
            {/* Database seed reset section */}
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#10b981' }}>Sandbox State Sanitization</h4>
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>Reset all SQL tables, coordinates, and queues to default seed states.</p>
              </div>
              <button
                className="btn btn-success"
                style={{ padding: '8px 14px' }}
                onClick={onResetDatabase}
                data-testid="btn-qa-reset-sandbox"
              >
                <RefreshCw size={14} />
                Reset Sandbox
              </button>
            </div>

            {/* Error Injection Controls */}
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '16px' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ef4444', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '12px' }}>
                <AlertTriangle size={14} />
                Network & Database Chaos Injector
              </h4>

              {/* Slider DB Delay */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
                  <label htmlFor="db-delay-slider" style={{ color: '#cbd5e1' }}>Simulated Database Latency:</label>
                  <span style={{ color: '#60a5fa', fontWeight: 'bold' }}>{config.dbDelayMs} ms</span>
                </div>
                <input
                  id="db-delay-slider"
                  type="range"
                  min="0"
                  max="4000"
                  step="500"
                  value={config.dbDelayMs}
                  onChange={(e) => onUpdateConfig({ dbDelayMs: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#3b82f6', background: 'rgba(255,255,255,0.1)', height: '6px', borderRadius: '3px', outline: 'none' }}
                  data-testid="slider-db-latency"
                />
              </div>

              {/* DB Outage Toggle */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>Inject Database Connection Fault</span>
                  <p style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Restricts SQL database queries, forcing 500 error codes.</p>
                </div>
                <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '40px', height: '20px' }}>
                  <input
                    type="checkbox"
                    checked={config.dbErrorActive}
                    onChange={(e) => onUpdateConfig({ dbErrorActive: e.target.checked })}
                    style={{ opacity: 0, width: 0, height: 0 }}
                    data-testid="toggle-db-outage"
                  />
                  <span style={{
                    position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: config.dbErrorActive ? '#ef4444' : 'rgba(255,255,255,0.1)',
                    borderRadius: '20px', transition: '.2s',
                    display: 'flex', alignItems: 'center', padding: '2px'
                  }}>
                    <span style={{
                      height: '16px', width: '16px', borderRadius: '50%', backgroundColor: '#fff', transition: '.2s',
                      transform: config.dbErrorActive ? 'translateX(20px)' : 'translateX(0)'
                    }}/>
                  </span>
                </label>
              </div>

              {/* MQ Outage Toggle */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>Inject RabbitMQ Queue Outage</span>
                  <p style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Simulates broker disconnect. Resolved jobs fail immediately.</p>
                </div>
                <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '40px', height: '20px' }}>
                  <input
                    type="checkbox"
                    checked={config.mqErrorActive}
                    onChange={(e) => onUpdateConfig({ mqErrorActive: e.target.checked })}
                    style={{ opacity: 0, width: 0, height: 0 }}
                    data-testid="toggle-mq-outage"
                  />
                  <span style={{
                    position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: config.mqErrorActive ? '#ef4444' : 'rgba(255,255,255,0.1)',
                    borderRadius: '20px', transition: '.2s',
                    display: 'flex', alignItems: 'center', padding: '2px'
                  }}>
                    <span style={{
                      height: '16px', width: '16px', borderRadius: '50%', backgroundColor: '#fff', transition: '.2s',
                      transform: config.mqErrorActive ? 'translateX(20px)' : 'translateX(0)'
                    }}/>
                  </span>
                </label>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
