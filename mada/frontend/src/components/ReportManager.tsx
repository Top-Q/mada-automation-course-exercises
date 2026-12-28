import React, { useState } from 'react';
import { FileText, ChevronDown, ChevronUp, Download, CheckCircle, Clock } from 'lucide-react';

interface ReportJob {
  id: string;
  incidentId: number;
  status: string;
  summary: string | null;
  createdAt: string;
  completedAt: string | null;
}

interface ReportManagerProps {
  reports: ReportJob[];
}

export const ReportManager: React.FC<ReportManagerProps> = ({ reports }) => {
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'badge-green';
      case 'PENDING': return 'badge-gray';
      case 'PROCESSING': return 'badge-blue';
      case 'FAILED': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedReportId(expandedReportId === id ? null : id);
  };

  return (
    <div className="glass-panel" data-testid="report-manager-panel">
      <div className="panel-header">
        <h3>
          <FileText className="text-pink-500 animate-pulse" size={18} />
          RabbitMQ Analytical Report Archives
        </h3>
        <span className="badge badge-gray">{reports.length} Reports</span>
      </div>
      <div className="panel-body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reports.length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: '#6b7280' }}>
              <Clock size={32} style={{ marginBottom: '8px', margin: '0 auto' }} />
              <p style={{ fontSize: '0.9rem' }}>No incident reports compiled yet.</p>
              <p style={{ fontSize: '0.75rem', marginTop: '4px' }}>Resolve an emergency incident to trigger a RabbitMQ report compilation.</p>
            </div>
          ) : (
            reports.map((rep) => {
              const isExpanded = expandedReportId === rep.id;
              let summaryData: any = null;
              if (rep.summary && rep.status === 'COMPLETED') {
                try {
                  summaryData = JSON.parse(rep.summary);
                } catch {
                  // Fallback if not stringified JSON
                }
              }

              return (
                <div
                  key={rep.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                  }}
                  data-testid={`report-card-${rep.id}`}
                >
                  <div
                    style={{
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                    onClick={() => toggleExpand(rep.id)}
                    data-testid={`report-header-${rep.id}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#cbd5e1' }}>
                        {rep.id}
                      </span>
                      <span className="badge badge-blue">
                        Inc #${rep.incidentId}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <span className={`badge ${getStatusBadge(rep.status)}`}>
                        {rep.status}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        {new Date(rep.createdAt).toLocaleTimeString()}
                      </span>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        padding: '16px',
                        borderTop: '1px solid var(--glass-border)',
                        background: 'rgba(0, 0, 0, 0.15)',
                      }}
                      data-testid={`report-body-${rep.id}`}
                    >
                      {rep.status === 'COMPLETED' && summaryData ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '10px' }}>
                              <span style={{ fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase' }}>Response Duration</span>
                              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '4px', color: '#60a5fa' }}>{summaryData.metrics?.responseTimeMinutes} mins</h4>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '10px' }}>
                              <span style={{ fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase' }}>Scene Duration</span>
                              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '4px', color: '#10b981' }}>{summaryData.metrics?.totalDurationMinutes} mins</h4>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '10px' }}>
                              <span style={{ fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase' }}>Distance Covered</span>
                              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '4px', color: '#a855f7' }}>{summaryData.metrics?.distanceTravelledKm} km</h4>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '10px' }}>
                              <span style={{ fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase' }}>Fuel Burned</span>
                              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '4px', color: '#f59e0b' }}>{summaryData.metrics?.fuelConsumedPercent}%</h4>
                            </div>
                          </div>

                          <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '12px' }}>
                            <span style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                              <CheckCircle size={12} className="text-green-400" /> Dispatch Narrative Log
                            </span>
                            <p style={{ fontSize: '0.8rem', color: '#e2e8f0', lineHeight: '1.5' }}>
                              {summaryData.narrative}
                            </p>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.7rem', color: '#4b5563' }}>
                              Completed at: {new Date(rep.completedAt || '').toLocaleString()}
                            </span>
                            <button
                              className="btn btn-outline"
                              style={{ padding: '4px 10px', fontSize: '0.7rem' }}
                              onClick={() => {
                                const element = document.createElement("a");
                                const file = new Blob([rep.summary || ''], {type: 'text/plain'});
                                element.href = URL.createObjectURL(file);
                                element.download = `Report_${rep.id}.json`;
                                document.body.appendChild(element);
                                element.click();
                                document.body.removeChild(element);
                              }}
                              data-testid={`btn-download-report-${rep.id}`}
                            >
                              <Download size={12} />
                              Export JSON
                            </button>
                          </div>
                        </div>
                      ) : rep.status === 'FAILED' ? (
                        <div style={{ color: '#ef4444', fontSize: '0.8rem', padding: '8px' }}>
                          <b>Error Report Output:</b>
                          <pre style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.2)', marginTop: '6px', fontFamily: 'monospace' }}>
                            {rep.summary}
                          </pre>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.8rem', padding: '8px' }}>
                          <span className="status-dot" style={{ backgroundColor: '#3b82f6' }}></span>
                          Background compilation in progress. Waiting for RabbitMQ consumer...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
