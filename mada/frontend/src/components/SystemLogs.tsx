import React, { useState } from 'react';
import { Terminal, RefreshCw, XCircle } from 'lucide-react';

interface SystemLog {
  id: number;
  source: string;
  level: string;
  message: string;
  timestamp: string;
}

interface SystemLogsProps {
  logs: SystemLog[];
  onRefresh?: () => void;
}

export const SystemLogs: React.FC<SystemLogsProps> = ({ logs, onRefresh }) => {
  const [filterSource, setFilterSource] = useState<string>('ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');

  const sources = ['ALL', 'REST_API', 'UDP_AVL', 'MQTT', 'RABBITMQ_WORKER'];
  const levels = ['ALL', 'INFO', 'WARN', 'ERROR'];

  const filteredLogs = logs.filter((log) => {
    const matchSource = filterSource === 'ALL' || log.source === filterSource;
    const matchLevel = filterLevel === 'ALL' || log.level === filterLevel;
    return matchSource && matchLevel;
  });

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR': return '#ef4444'; // Red
      case 'WARN': return '#f59e0b';  // Orange
      default: return '#34d399';      // Emerald
    }
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'UDP_AVL': return { bg: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa' };
      case 'MQTT': return { bg: 'rgba(168, 85, 247, 0.1)', color: '#c084fc' };
      case 'RABBITMQ_WORKER': return { bg: 'rgba(236, 72, 153, 0.1)', color: '#f472b6' };
      default: return { bg: 'rgba(156, 163, 175, 0.1)', color: '#94a3b8' };
    }
  };

  return (
    <div className="glass-panel" data-testid="system-logs-panel">
      <div className="panel-header">
        <h3 style={{ fontFamily: "'Courier New', Courier, monospace" }}>
          <Terminal className="text-emerald-400" size={18} />
          SYSTEM_KERNEL_LOGGER
        </h3>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn btn-outline btn-icon-only"
            onClick={onRefresh}
            aria-label="Refresh logs feed"
            data-testid="btn-refresh-logs"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div style={{ padding: '12px 24px', background: 'rgba(0, 0, 0, 0.2)', borderBottom: '1px solid var(--glass-border)', display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>Source:</span>
          <div style={{ display: 'flex', gap: '4px' }}>
            {sources.map(src => (
              <button
                key={src}
                onClick={() => setFilterSource(src)}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: '1px solid',
                  borderColor: filterSource === src ? 'rgba(59, 130, 246, 0.4)' : 'transparent',
                  background: filterSource === src ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  color: filterSource === src ? '#60a5fa' : '#94a3b8',
                  fontWeight: filterSource === src ? 'bold' : 'normal',
                }}
                data-testid={`filter-source-${src}`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>Severity:</span>
          <div style={{ display: 'flex', gap: '4px' }}>
            {levels.map(lvl => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: '1px solid',
                  borderColor: filterLevel === lvl ? 'rgba(59, 130, 246, 0.4)' : 'transparent',
                  background: filterLevel === lvl ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  color: filterLevel === lvl ? '#60a5fa' : '#94a3b8',
                  fontWeight: filterLevel === lvl ? 'bold' : 'normal',
                }}
                data-testid={`filter-level-${lvl}`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-body" style={{ background: '#070a13', padding: '16px' }}>
        <div 
          style={{ 
            fontFamily: "'Courier New', Courier, monospace",
            fontSize: '0.8rem',
            lineHeight: '1.5',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            height: '100%',
            overflowY: 'auto'
          }}
          data-testid="terminal-log-output"
        >
          {filteredLogs.length === 0 ? (
            <div style={{ color: '#4b5563', textAlign: 'center', padding: '40px 0' }}>
              <XCircle size={24} style={{ margin: '0 auto 8px', color: '#4b5563' }} />
              -- NO LOG ENTRIES REGISTERED --
            </div>
          ) : (
            filteredLogs.map((log) => {
              const srcBadge = getSourceBadge(log.source);
              return (
                <div key={log.id} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }} data-testid={`log-row-${log.id}`}>
                  <span style={{ color: '#4b5563', userSelect: 'none', flexShrink: 0 }}>
                    [{new Date(log.timestamp).toLocaleTimeString()}]
                  </span>
                  
                  <span 
                    style={{ 
                      color: srcBadge.color, 
                      background: srcBadge.bg, 
                      padding: '1px 4px', 
                      borderRadius: '3px',
                      fontSize: '0.7rem',
                      fontWeight: 'bold',
                      flexShrink: 0
                    }}
                    data-testid={`log-source-${log.id}`}
                  >
                    {log.source}
                  </span>

                  <span 
                    style={{ 
                      color: getLevelColor(log.level), 
                      fontWeight: 'bold',
                      flexShrink: 0
                    }}
                    data-testid={`log-level-${log.id}`}
                  >
                    [{log.level}]
                  </span>

                  <span style={{ color: '#e2e8f0', wordBreak: 'break-all' }} data-testid={`log-msg-${log.id}`}>
                    {log.message}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
