import { X } from 'lucide-react';
import { FLASK_API_ENDPOINTS } from '../data/sampleData';

interface ApiContractModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiContractModal({ open, onClose }: ApiContractModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="flask-api-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto surface-card rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#12161C] px-6 py-4 border-b border-[#222832] flex items-center justify-between gap-4">
          <div>
            <h2
              id="flask-api-modal-title"
              className="font-display text-lg font-bold text-[#F8FAFC]"
            >
              Python Flask API Contract
            </h2>
            <p className="text-xs text-[#64748B]">
              Expected JSON payloads to replace the current sample preview data
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#64748B] hover:text-white rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 divide-y divide-[#222832]">
          {FLASK_API_ENDPOINTS.map((ep) => (
            <div key={ep.path} className="py-5 first:pt-0 last:pb-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#60A5FA] bg-[#132033] border border-[#1E3A5F] px-2 py-0.5 rounded">
                  {ep.method}
                </span>
                <code className="font-mono text-sm font-medium text-[#F8FAFC]">{ep.path}</code>
              </div>
              <p className="text-xs text-[#94A3B8]">{ep.purpose}</p>
              <pre className="p-3.5 bg-[#0B0D10] border border-[#222832] text-[#CBD5E1] rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
                {ep.sampleResponse}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
