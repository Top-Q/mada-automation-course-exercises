import React, { useState, useEffect, useRef } from 'react';
import { Map, Shield, FileText, Terminal, BookOpen, HeartPulse, RefreshCw } from 'lucide-react';
import { LeafletMap } from './components/LeafletMap';
import { FleetTable } from './components/FleetTable';
import { ControlPanel } from './components/ControlPanel';
import { SystemLogs } from './components/SystemLogs';
import { ReportManager } from './components/ReportManager';
import { QAPortal } from './components/QAPortal';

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

interface SystemLog {
  id: number;
  source: string;
  level: string;
  message: string;
  timestamp: string;
}

interface ReportJob {
  id: string;
  incidentId: number;
  status: string;
  summary: string | null;
  createdAt: string;
  completedAt: string | null;
}

interface QAConfig {
  dbDelayMs: number;
  dbErrorActive: boolean;
  mqErrorActive: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:3001`;

function App() {
  const [activeTab, setActiveTab] = useState<'MAP' | 'FLEET' | 'REPORTS' | 'LOGS' | 'QA'>('MAP');
  
  const [fleet, setFleet] = useState<Ambulance[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [reports, setReports] = useState<ReportJob[]>([]);
  
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  
  const [qaConfig, setQaConfig] = useState<QAConfig>({
    dbDelayMs: 0,
    dbErrorActive: false,
    mqErrorActive: false,
  });

  const [inspectorActive, setInspectorActive] = useState(false);
  const [inspectorData, setInspectorData] = useState<{ x: number; y: number; xpath: string; role: string; testid: string } | null>(null);
  
  const hoveredElementRef = useRef<HTMLElement | null>(null);

  // 1. Establish SSE real-time stream connection
  useEffect(() => {
    console.log(`Connecting to SSE stream at ${API_URL}/api/events...`);
    const eventSource = new EventSource(`${API_URL}/api/events`);

    eventSource.addEventListener('init', (e: any) => {
      const data = JSON.parse(e.data);
      setFleet(data.fleet || []);
      setIncidents(data.incidents || []);
    });

    eventSource.addEventListener('fleet_update', (e: any) => {
      const data = JSON.parse(e.data);
      setFleet(data);
    });

    eventSource.addEventListener('incident_created', (e: any) => {
      const data = JSON.parse(e.data);
      setIncidents((prev) => [data, ...prev]);
    });

    eventSource.addEventListener('incident_updated', (e: any) => {
      const data = JSON.parse(e.data);
      setIncidents((prev) => prev.map((inc) => (inc.id === data.id ? data : inc)));
    });

    eventSource.onerror = (err) => {
      console.warn('SSE stream error, retrying...', err);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // 2. Poll historical metrics on background timer (logs, reports)
  const fetchHistoricalData = async () => {
    try {
      const [logsRes, reportsRes] = await Promise.all([
        fetch(`${API_URL}/api/logs`),
        fetch(`${API_URL}/api/reports`),
      ]);
      if (logsRes.ok) setLogs(await logsRes.json());
      if (reportsRes.ok) setReports(await reportsRes.json());
    } catch (e) {
      console.error('Failed to sync logs/reports:', e);
    }
  };

  useEffect(() => {
    fetchHistoricalData();
    const interval = setInterval(fetchHistoricalData, 3000);
    return () => clearInterval(interval);
  }, []);

  // 3. REST API Operations
  const handleCreateIncident = async (title: string, priority: string, description: string) => {
    // Generate random coordinates in Tel Aviv area for mapping
    const lat = 32.06 + Math.random() * 0.03;
    const lng = 34.76 + Math.random() * 0.04;

    try {
      const res = await fetch(`${API_URL}/api/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, priority, description, lat, lng }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Failed: ${err.error || 'Server error'}`);
      } else {
        fetchHistoricalData();
      }
    } catch (e) {
      alert('Network request failed.');
    }
  };

  const handleDispatchVehicle = async (ambulanceCode: string, incidentId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ambulanceCode, incidentId }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Failed to dispatch: ${err.error || 'Server error'}`);
      } else {
        setSelectedIncident(null);
        fetchHistoricalData();
      }
    } catch (e) {
      alert('Network request failed.');
    }
  };

  const handleResolveIncident = async (incidentId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/incidents/${incidentId}/resolve`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Failed to resolve: ${err.error || 'Server error'}`);
      } else {
        setSelectedIncident(null);
        fetchHistoricalData();
      }
    } catch (e) {
      alert('Network request failed.');
    }
  };

  // Mock fleet table operation (Toggle siren or trigger mock maintenance)
  const handleFleetAction = async (action: 'siren' | 'maintenance', code: string) => {
    if (action === 'maintenance') {
      alert(`Asset service scheduling dispatched for ${code}. Standard operation parameters locked.`);
    } else {
      // siren toggle mock status sync via REST simulation
      try {
        const amb = fleet.find(a => a.code === code);
        if (!amb) return;
        
        await fetch(`${API_URL}/api/qa/mock-error`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        // Trigger simulation status update via backend MQTT trigger placeholder if needed
        alert(`Siren toggle request dispatched via MQTT topic 'mada/ambulance/${code}/status'. Simulator will lock state.`);
      } catch {}
    }
  };

  const handleResetDatabase = async () => {
    try {
      const res = await fetch(`${API_URL}/api/qa/reset`, { method: 'POST' });
      if (res.ok) {
        alert('Database clean seed execution completed.');
        setQaConfig({ dbDelayMs: 0, dbErrorActive: false, mqErrorActive: false });
        fetchHistoricalData();
      }
    } catch {
      alert('Reset failed.');
    }
  };

  const handleUpdateConfig = async (newConfig: Partial<QAConfig>) => {
    const updated = { ...qaConfig, ...newConfig };
    setQaConfig(updated);
    try {
      await fetch(`${API_URL}/api/qa/mock-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch {
      console.error('Failed to sync chaos config.');
    }
  };

  // 4. Element Locator Inspector Engine (DOM Analyzer)
  useEffect(() => {
    if (!inspectorActive) {
      if (hoveredElementRef.current) {
        hoveredElementRef.current.classList.remove('inspector-highlight');
        hoveredElementRef.current = null;
      }
      setInspectorData(null);
      return;
    }

    const buildXPath = (element: HTMLElement): string => {
      if (element.id) return `//*[@id="${element.id}"]`;
      if (element === document.body) return '/html/body';

      let ix = 0;
      const siblings = element.parentNode ? element.parentNode.childNodes : [];
      for (let i = 0; i < siblings.length; i++) {
        const sibling = siblings[i] as HTMLElement;
        if (sibling === element) {
          return `${buildXPath(element.parentNode as HTMLElement)}/${element.tagName.toLowerCase()}[${ix + 1}]`;
        }
        if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
          ix++;
        }
      }
      return '';
    };

    const getARIALabel = (element: HTMLElement): string => {
      const role = element.getAttribute('role') || '';
      const ariaLabel = element.getAttribute('aria-label') || '';
      const tag = element.tagName.toLowerCase();
      
      if (role) return role.toUpperCase();
      if (tag === 'button') return 'BUTTON';
      if (tag === 'select') return 'COMBOBOX';
      if (tag === 'input') return `INPUT (${element.getAttribute('type') || 'text'})`;
      if (tag === 'table') return 'TABLE';
      return 'ELEMENT';
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target || target === document.body || target === document.documentElement) return;
      
      if (hoveredElementRef.current && hoveredElementRef.current !== target) {
        hoveredElementRef.current.classList.remove('inspector-highlight');
      }

      hoveredElementRef.current = target;
      target.classList.add('inspector-highlight');

      const xpath = buildXPath(target);
      const role = getARIALabel(target);
      const testid = target.getAttribute('data-testid') || 'None';

      setInspectorData({
        x: e.clientX + 15,
        y: e.clientY + 15,
        xpath,
        role,
        testid,
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (inspectorData) {
        setInspectorData((prev) => prev ? { ...prev, x: e.clientX + 15, y: e.clientY + 15 } : null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const target = e.target as HTMLElement;
      if (!target) return;

      const xpath = buildXPath(target);
      const testid = target.getAttribute('data-testid');
      const role = getARIALabel(target);

      let preferredSelector = '';
      if (testid) preferredSelector = `[data-testid="${testid}"]`;
      else if (role !== 'ELEMENT') preferredSelector = `Role: ${role}`;
      else preferredSelector = xpath;

      navigator.clipboard.writeText(preferredSelector).then(() => {
        alert(`Locator copied to clipboard!\n\n${preferredSelector}`);
      });

      setInspectorActive(false);
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mousemove', handleMouseMove, true);
      document.removeEventListener('click', handleClick, true);
      if (hoveredElementRef.current) {
        hoveredElementRef.current.classList.remove('inspector-highlight');
      }
    };
  }, [inspectorActive, inspectorData]);

  return (
    <div className="app-container" data-testid="command-center-root">
      
      {/* 1. LEFT SIDEBAR MENU NAVIGATION */}
      <aside className="sidebar" role="navigation" aria-label="Main Dispatch Sidebar Menu">
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            <HeartPulse className="text-red-500 animate-pulse" size={24} />
          </div>
          <h1>MADA Command</h1>
        </div>

        <nav className="sidebar-menu">
          <button
            className={`menu-link ${activeTab === 'MAP' ? 'active' : ''}`}
            onClick={() => setActiveTab('MAP')}
            data-testid="nav-menu-map"
          >
            <Map size={18} />
            Live Dispatch Map
          </button>
          <button
            className={`menu-link ${activeTab === 'FLEET' ? 'active' : ''}`}
            onClick={() => setActiveTab('FLEET')}
            data-testid="nav-menu-fleet"
          >
            <Shield size={18} />
            Fleet Status Grid
          </button>
          <button
            className={`menu-link ${activeTab === 'REPORTS' ? 'active' : ''}`}
            onClick={() => setActiveTab('REPORTS')}
            data-testid="nav-menu-reports"
          >
            <FileText size={18} />
            RabbitMQ Reports
          </button>
          <button
            className={`menu-link ${activeTab === 'LOGS' ? 'active' : ''}`}
            onClick={() => setActiveTab('LOGS')}
            data-testid="nav-menu-logs"
          >
            <Terminal size={18} />
            System Events Kernel
          </button>
          <button
            className={`menu-link ${activeTab === 'QA' ? 'active' : ''}`}
            onClick={() => setActiveTab('QA')}
            data-testid="nav-menu-qa"
          >
            <BookOpen size={18} />
            QA Sandbox Portal
          </button>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span>UDP AVL Sockets</span>
            <span style={{ color: '#10b981', fontWeight: 'bold' }}>PORT 41234</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>MQTT Broker</span>
            <span style={{ color: '#a855f7', fontWeight: 'bold' }}>PORT 1883</span>
          </div>
        </div>
      </aside>

      {/* 2. MAIN APP CONTENT CONTAINER */}
      <main className="main-content" role="main">
        <header className="header-bar">
          <div className="header-title">
            <h2>
              {activeTab === 'MAP' && 'Rescue Operations Console'}
              {activeTab === 'FLEET' && 'Fleet Telemetry Management'}
              {activeTab === 'REPORTS' && 'RabbitMQ Analytical Archives'}
              {activeTab === 'LOGS' && 'Real-time System Audit Kernel'}
              {activeTab === 'QA' && 'Automation QA Reference Sandbox'}
            </h2>
          </div>
          <div className="header-status">
            <div className="status-indicator">
              <span className="status-dot"></span>
              Live Node Server Connected
            </div>
          </div>
        </header>

        {/* Content Body viewport */}
        <section className="content-body">
          {activeTab === 'MAP' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px', height: '100%' }}>
              <LeafletMap 
                fleet={fleet} 
                incidents={incidents} 
                onSelectIncident={(inc) => setSelectedIncident(inc)}
              />
              <ControlPanel
                incidents={incidents}
                fleet={fleet}
                onCreateIncident={handleCreateIncident}
                onDispatchVehicle={handleDispatchVehicle}
                onResolveIncident={handleResolveIncident}
                selectedIncidentFromMap={selectedIncident}
                onClearSelectedMapIncident={() => setSelectedIncident(null)}
              />
            </div>
          )}

          {activeTab === 'FLEET' && (
            <FleetTable fleet={fleet} onAction={handleFleetAction} />
          )}

          {activeTab === 'REPORTS' && (
            <ReportManager reports={reports} />
          )}

          {activeTab === 'LOGS' && (
            <SystemLogs logs={logs} onRefresh={fetchHistoricalData} />
          )}

          {activeTab === 'QA' && (
            <QAPortal
              config={qaConfig}
              onUpdateConfig={handleUpdateConfig}
              onResetDatabase={handleResetDatabase}
              inspectorActive={inspectorActive}
              onToggleInspector={setInspectorActive}
            />
          )}
        </section>
      </main>

      {/* 3. ELEMENT LOCATOR INSPECTOR FLOATING HUD */}
      {inspectorActive && inspectorData && (
        <div
          className="inspector-overlay"
          style={{
            left: `${inspectorData.x}px`,
            top: `${inspectorData.y}px`,
          }}
          role="tooltip"
          aria-label="Hovered Element Diagnostics Locator Info"
        >
          <div style={{ borderBottom: '1px solid rgba(59,130,246,0.3)', paddingBottom: '4px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#3b82f6', fontWeight: 'bold' }}>QA ELEMENT DETECTOR</span>
            <span style={{ background: 'rgba(59,130,246,0.2)', padding: '1px 5px', borderRadius: '3px', color: '#60a5fa' }}>{inspectorData.role}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div>
              <span style={{ color: '#94a3b8' }}>data-testid:</span>{' '}
              <span style={{ color: inspectorData.testid !== 'None' ? '#f43f5e' : '#6b7280', fontWeight: 'bold' }}>
                {inspectorData.testid}
              </span>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>XPath:</span>{' '}
              <span style={{ color: '#10b981', wordBreak: 'break-all' }}>{inspectorData.xpath}</span>
            </div>
          </div>
          <div style={{ marginTop: '8px', fontSize: '0.65rem', color: '#6b7280', borderTop: '1px solid var(--glass-border)', paddingTop: '4px', textAlign: 'center' }}>
            🖱️ Click element to copy its preferred locator & exit
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
