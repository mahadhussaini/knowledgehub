import { useState } from 'react';
import RevisionsPanel from './RevisionsPanel';
import AttachmentsPanel from './AttachmentsPanel';
import AnalyticsPanel from './AnalyticsPanel';

type PanelType = 'revisions' | 'attachments' | 'analytics';

export default function RightSidePanel({ pageId, onRestored }: { pageId: string; onRestored?: () => void }) {
  const [activePanel, setActivePanel] = useState<PanelType>('analytics');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const panels = [
    { id: 'analytics' as PanelType, label: 'Analytics', icon: '📊' },
    { id: 'attachments' as PanelType, label: 'Files', icon: '📎' },
    { id: 'revisions' as PanelType, label: 'History', icon: '🕒' },
  ];

  if (isCollapsed) {
    return (
      <div className="fixed right-0 top-1/2 transform -translate-y-1/2 bg-white border-l border-gray-200 shadow-lg rounded-l-lg">
        <div className="p-2">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
            title="Expand panel"
          >
            ◀
          </button>
        </div>
        <div className="flex flex-col p-2">
          {panels.map((panel) => (
            <button
              key={panel.id}
              onClick={() => {
                setActivePanel(panel.id);
                setIsCollapsed(false);
              }}
              className={`p-2 mb-1 rounded text-sm ${
                activePanel === panel.id
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
              title={panel.label}
            >
              {panel.icon}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 shadow-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <h3 className="font-medium text-gray-900">Page Tools</h3>
        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded"
          title="Collapse panel"
        >
          ▶
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        {panels.map((panel) => (
          <button
            key={panel.id}
            onClick={() => setActivePanel(panel.id)}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activePanel === panel.id
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <span className="mr-2">{panel.icon}</span>
            {panel.label}
          </button>
        ))}
      </div>

      {/* Panel Content */}
      <div className="h-full overflow-y-auto">
        <div className="p-4">
          {activePanel === 'analytics' && <AnalyticsPanel pageId={pageId} />}
          {activePanel === 'attachments' && <AttachmentsPanel pageId={pageId} />}
          {activePanel === 'revisions' && <RevisionsPanel pageId={pageId} onRestored={onRestored} />}
        </div>
      </div>
    </div>
  );
} 