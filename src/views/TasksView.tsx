import React, { useState } from 'react';
import { Bot, Plus } from 'lucide-react';
import { allCampaigns, campById, OWNERS } from '../engine/dataset';
import { addDays } from '../engine/format';
import { useGrowthStore } from '../state/useGrowthStore';
import { Card, ModalSheet } from '../components/ui/Primitives';
import type { TaskPriority, TaskStatus } from '../engine/types';

export const TasksView: React.FC = () => {
  const { state, snap, setTaskStatus, deleteTask, saveTask } = useGrowthStore();
  const [editingTaskId, setEditingTaskId] = useState<string | null | undefined>(undefined);
  const [mobileCol, setMobileCol] = useState<TaskStatus>('todo');

  const groups: { key: TaskStatus; label: string }[] = [
    { key: 'todo', label: 'To do' },
    { key: 'doing', label: 'In progress' },
    { key: 'done', label: 'Done' },
  ];

  const campNameOf = (id: string) => (id ? campById(state, id)?.name || '—' : '—');

  const renderColumn = (g: { key: TaskStatus; label: string }) => {
    const items = state.tasks.filter((t) => t.status === g.key);
    return (
      <div key={g.key} className="space-y-2.5">
        <h4 className="text-xs font-semibold text-slate-600">
          {g.label} ({items.length})
        </h4>
        <div className="divide-y divide-slate-100 rounded-xl bg-slate-50/70 px-3">
          {items.map((t) => {
            const overdue = Boolean(t.due && t.due < snap.as_of && t.status !== 'done');
            return (
              <div key={t.id} className="py-3">
                <div className="text-sm font-semibold text-slate-900">{t.title}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs leading-relaxed text-slate-500">
                  <span>{campNameOf(t.camp)}</span>
                  <span>/</span>
                  <span>{t.owner}</span>
                  <span>/</span>
                  <span className={overdue ? 'font-semibold text-rose-700' : ''}>
                    due {t.due || '—'}
                    {overdue ? ' (overdue)' : ''}
                  </span>
                  <span>/</span>
                  <span>{t.priority}</span>
                  {t.source === 'ai' && (
                    <span className="inline-flex items-center gap-1 text-blue-700">
                      <Bot className="h-3.5 w-3.5" /> AI
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {groups
                    .filter((x) => x.key !== g.key)
                    .map((x) => (
                      <button
                        key={x.key}
                        type="button"
                        onClick={() => setTaskStatus(t.id, x.key)}
                        className="min-h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Move to {x.key}
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => setEditingTaskId(t.id)}
                    className="min-h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(t.id)}
                    className="min-h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
          {!items.length && (
            <p className="py-6 text-center text-xs text-slate-400">No tasks</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <Card
      title="Tasks & action items"
      action={
        <button
          type="button"
          onClick={() => setEditingTaskId(null)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" /> New task
        </button>
      }
    >
      {/* Mobile status switcher */}
      <div className="mb-3 flex gap-1.5 md:hidden">
        {groups.map((g) => {
          const count = state.tasks.filter((t) => t.status === g.key).length;
          const active = mobileCol === g.key;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => setMobileCol(g.key)}
              className={`min-h-9 flex-1 rounded-lg text-xs font-semibold ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {g.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="md:hidden">{renderColumn(groups.find((g) => g.key === mobileCol)!)}</div>

      <div className="hidden gap-4 md:grid md:grid-cols-3">{groups.map(renderColumn)}</div>

      {editingTaskId !== undefined && (
        <TaskFormModal
          taskId={editingTaskId}
          onClose={() => setEditingTaskId(undefined)}
          onSave={(data) => {
            saveTask(editingTaskId, data);
            setEditingTaskId(undefined);
          }}
        />
      )}
    </Card>
  );
};

const TaskFormModal: React.FC<{
  taskId: string | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    camp: string;
    owner: string;
    due: string;
    priority: TaskPriority;
    status: TaskStatus;
  }) => void;
}> = ({ taskId, onClose, onSave }) => {
  const { state } = useGrowthStore();
  const existing = taskId ? state.tasks.find((t) => t.id === taskId) : null;
  const [title, setTitle] = useState(existing?.title || '');
  const [camp, setCamp] = useState(existing?.camp || '');
  const [owner, setOwner] = useState(existing?.owner || OWNERS[4]);
  const [due, setDue] = useState(existing?.due || addDays(state.asOf, 7));
  const [priority, setPriority] = useState<TaskPriority>(existing?.priority || 'medium');
  const [status, setStatus] = useState<TaskStatus>(existing?.status || 'todo');

  const camps = allCampaigns(state);
  const owners = [...new Set([...OWNERS, owner].filter(Boolean))];

  return (
    <ModalSheet open onClose={onClose} title={taskId ? 'Edit task' : 'New task'}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onSave({ title: title.trim(), camp, owner, due, priority, status });
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Campaign</label>
            <select
              value={camp}
              onChange={(e) => setCamp(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">— none —</option>
              {camps.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Owner</label>
            <select
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Due</label>
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="high">high</option>
              <option value="medium">medium</option>
              <option value="low">low</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="todo">todo</option>
              <option value="doing">doing</option>
              <option value="done">done</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-slate-200 px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
