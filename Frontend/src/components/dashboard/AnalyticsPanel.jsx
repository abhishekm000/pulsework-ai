import { useEffect, useState } from "react";
import {
  getAnalyticsExportUrl,
  getUserAnalytics,
} from "../../services/workspaceService";

function AnalyticsPanel() {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    getUserAnalytics()
      .then((res) => setAnalytics(res.analytics || null))
      .catch(() => {});
  }, []);

  if (!analytics) return null;

  const maxBar = Math.max(
    1,
    ...(analytics.weekly || []).map((d) => Math.max(d.created, d.completed))
  );

  return (
    <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#222222]">
            Productivity Analytics
          </h3>
          <p className="text-xs text-gray-500">
            Real-time metrics calculated from MongoDB tasks
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-gray-500">Productivity Score</p>
            <p className="text-xl font-extrabold text-[#FA8112]">
              {analytics.productivityScore}/100
            </p>
          </div>
          <a
            href={getAnalyticsExportUrl()}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-bold text-[#222222] transition"
          >
            ↓ Export CSV Report
          </a>
        </div>
      </div>

      {/* WEEKLY BAR CHART */}
      <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4">
        {(analytics.weekly || []).map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <div className="flex items-end gap-1 h-24 w-full justify-center">
              <div
                title={`Created: ${d.created}`}
                className="w-3 bg-[#F5E7C6] rounded-t"
                style={{ height: `${Math.max(6, (d.created / maxBar) * 100)}%` }}
              />
              <div
                title={`Completed: ${d.completed}`}
                className="w-3 bg-[#FA8112] rounded-t"
                style={{ height: `${Math.max(6, (d.completed / maxBar) * 100)}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-gray-500">{d.day}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#F5E7C6] text-xs text-gray-600">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#F5E7C6] inline-block" /> Created
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#FA8112] inline-block" /> Completed
          </span>
        </div>
        <div>
          Completion Rate: <strong>{analytics.completionRate}%</strong> • High Priority:{" "}
          <strong>{analytics.priorityDistribution?.High || 0}</strong> • Medium:{" "}
          <strong>{analytics.priorityDistribution?.Medium || 0}</strong> • Low:{" "}
          <strong>{analytics.priorityDistribution?.Low || 0}</strong>
        </div>
      </div>
    </div>
  );
}

export default AnalyticsPanel;
