import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Trash2, ArrowDown } from 'lucide-react';

interface LogStreamViewerProps {
  isStreaming?: boolean;
}

export const LogStreamViewer: React.FC<LogStreamViewerProps> = ({ isStreaming = false }) => {
  const [logs, setLogs] = useState<string[]>([]);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [filter, setFilter] = useState<string>('');
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let eventSource: EventSource | null = null;

    if (isStreaming) {
      eventSource = new EventSource('/api/training/logs');
      eventSource.addEventListener('log', (event: MessageEvent) => {
        setLogs(prev => [...prev, event.data]);
      });
      eventSource.addEventListener('status', (event: MessageEvent) => {
        setLogs(prev => [...prev, `ℹ️ Training Status Changed: ${event.data}`]);
      });
      eventSource.onerror = () => {
        // Closed or polling
      };
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [isStreaming]);

  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = filter
    ? logs.filter(l => l.toLowerCase().includes(filter.toLowerCase()))
    : logs;

  return (
    <div className="flex flex-col h-full bg-[#0a0812] border border-white/10 rounded-xl overflow-hidden shadow-2xl font-mono text-xs">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10">
        <div className="flex items-center gap-2 text-slate-300">
          <Terminal className="w-4 h-4 text-purple-400" />
          <span className="font-bold">Live Subprocess Training Terminal</span>
          {isStreaming && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-sans">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Streaming Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Filter logs..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="bg-black/50 border border-white/10 rounded px-2 py-1 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`p-1.5 rounded hover:bg-white/10 transition-colors ${autoScroll ? 'text-purple-400' : 'text-slate-500'}`}
            title="Toggle Auto-scroll"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setLogs([])}
            className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-white/10 transition-colors"
            title="Clear logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Log Body */}
      <div
        ref={logContainerRef}
        className="flex-1 p-4 overflow-y-auto space-y-1 text-slate-300 leading-relaxed select-text"
        style={{ minHeight: '280px', maxHeight: '520px' }}
      >
        {filteredLogs.length === 0 ? (
          <div className="text-slate-600 italic py-8 text-center">
            No training logs captured yet. Logs will stream live when a training run is initiated.
          </div>
        ) : (
          filteredLogs.map((log, i) => {
            let color = 'text-slate-300';
            if (log.includes('ERROR') || log.includes('Failed') || log.includes('❌')) {
              color = 'text-rose-400 font-bold';
            } else if (log.includes('WARNING') || log.includes('⚠️')) {
              color = 'text-amber-400';
            } else if (log.includes('✅') || log.includes('SUCCESS') || log.includes('completed')) {
              color = 'text-emerald-400 font-bold';
            } else if (log.includes('Epoch') || log.includes('epochs') || log.includes('mAP')) {
              color = 'text-purple-300';
            }

            return (
              <div key={i} className={`${color} whitespace-pre-wrap break-all`}>
                <span className="text-slate-600 select-none mr-2">[{i + 1}]</span>
                {log}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
