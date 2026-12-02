import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, History } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { ActivityEvent } from '../types/orbit';
import { formatRelativeTime } from '../utils/calculations';
import { Avatar, Button } from '../components/ui/Primitives';

export const ActivityPage: React.FC = () => {
  const {
    state,
    activeWorkspace,
    workspaceActivities,
    workspaceNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    openTask,
    openProject,
    setActiveView,
  } = useOrbit();

  const [activityFilter, setActivityFilter] = useState<'all' | 'tasks' | 'comments' | 'projects'>('all');
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  const filteredActivities = useMemo(() => {
    return workspaceActivities.filter((a: ActivityEvent) => {
      if (activityFilter === 'tasks') {
        return ['task_created', 'task_updated', 'task_completed', 'task_blocked'].includes(a.kind);
      }
      if (activityFilter === 'comments') return a.kind === 'comment_added';
      if (activityFilter === 'projects') {
        return ['project_updated', 'milestone_completed', 'workspace_created'].includes(a.kind);
      }
      return true;
    });
  }, [workspaceActivities, activityFilter]);

  const filteredNotifications = useMemo(
    () =>
      notifFilter === 'unread'
        ? workspaceNotifications.filter((n) => !n.read)
        : workspaceNotifications,
    [workspaceNotifications, notifFilter]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold orbit-text-primary">Activity &amp; Operational Inbox</h2>
        <p className="text-xs orbit-text-secondary">
          Real-time engineering audit stream and alert inbox for {activeWorkspace.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Alerts & Notifications Inbox */}
        <section className="lg:col-span-5 orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold orbit-text-primary">Inbox Alerts</h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="orbit-elevated rounded-lg p-0.5 border orbit-border inline-flex text-[11px]">
                <button
                  type="button"
                  onClick={() => setNotifFilter('all')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    notifFilter === 'all' ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setNotifFilter('unread')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    notifFilter === 'unread' ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
                  }`}
                >
                  Unread
                </button>
              </div>
              <Button
                size="xs"
                variant="ghost"
                leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                onClick={markAllNotificationsRead}
              >
                Clear
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {filteredNotifications.length === 0 ? (
              <div className="orbit-elevated rounded-xl p-8 text-center text-xs orbit-text-muted">
                Inbox zero. No {notifFilter === 'unread' ? 'unread ' : ''}notifications.
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const badge =
                  n.severity === 'critical'
                    ? 'bg-rose-500'
                    : n.severity === 'warning'
                      ? 'bg-amber-400'
                      : n.severity === 'success'
                        ? 'bg-emerald-400'
                        : 'bg-indigo-400';

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.entityType === 'task' && n.entityId) openTask(n.entityId);
                      else if (n.entityType === 'project' && n.entityId) {
                        setActiveView('projects');
                        openProject(n.entityId);
                      }
                    }}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      n.read
                        ? 'orbit-elevated orbit-border opacity-75'
                        : 'bg-indigo-500/[0.06] border-indigo-500/30 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${badge}`} />
                        <span className="text-xs font-semibold orbit-text-primary truncate">{n.title}</span>
                      </div>
                      <span className="text-[10px] font-mono orbit-text-muted shrink-0">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs orbit-text-secondary mt-1 leading-relaxed">{n.message}</p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Engineering Activity Feed */}
        <section className="lg:col-span-7 orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold orbit-text-primary">Workspace Audit Stream</h3>
            </div>
            <div className="flex flex-wrap gap-1 orbit-elevated rounded-lg p-0.5 border orbit-border text-[11px]">
              {(
                [
                  { id: 'all', label: 'All Events' },
                  { id: 'tasks', label: 'Tasks' },
                  { id: 'comments', label: 'Comments' },
                  { id: 'projects', label: 'Projects' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    activityFilter === tab.id ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y orbit-border">
            {filteredActivities.length === 0 ? (
              <div className="py-10 text-center text-xs orbit-text-muted">
                No activity events recorded for this filter.
              </div>
            ) : (
              filteredActivities.map((act) => {
                const actor = state.members.find((m) => m.id === act.actorId);
                return (
                  <div
                    key={act.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar member={actor} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs orbit-text-primary">
                          <span className="font-semibold">{actor?.name ?? 'System'}</span>{' '}
                          <span className="orbit-text-secondary">·</span>{' '}
                          <button
                            type="button"
                            onClick={() => {
                              if (act.entityType === 'task') openTask(act.entityId);
                              else if (act.entityType === 'project') {
                                setActiveView('projects');
                                openProject(act.entityId);
                              }
                            }}
                            className="hover:text-indigo-400 text-left cursor-pointer"
                          >
                            {act.summary}
                          </button>
                        </div>
                        {act.detail && (
                          <p className="text-[11px] orbit-text-muted mt-0.5">{act.detail}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-[10.5px] font-mono orbit-text-muted shrink-0">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
