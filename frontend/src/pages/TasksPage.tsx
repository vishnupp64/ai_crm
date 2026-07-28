import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Calendar, CheckSquare, Clock, Trash2, Pencil, Filter } from 'lucide-react';
import { toast } from 'sonner';
import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useCustomers,
} from '@/hooks/useApi';
import { LoadingScreen, EmptyState, SearchInput } from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { formatFullName, formatDate, formatDueDate, cn } from '@/lib/utils';
import { TaskPriority, TaskStatus, Task } from '@/types';
import { Link } from 'react-router-dom';

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  dueDate: z.string().optional(),
  customerId: z.string().optional(),
  opportunityId: z.string().optional(),
});

type TaskForm = z.infer<typeof taskSchema>;

const STATUS_FILTERS: { value: TaskStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
];

export default function TasksPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const statusQuery = statusFilter === 'ALL' ? undefined : statusFilter;

  const { data, isLoading } = useTasks({ status: statusQuery });
  const { data: customersData } = useCustomers({ limit: 100 });
  const customers = customersData?.data || [];

  const createMutation = useCreateTask({
    onSuccess: () => {
      toast.success('Task created');
      setFormOpen(false);
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Failed to create task'),
  });

  const updateMutation = useUpdateTask({
    onSuccess: () => {
      toast.success('Task updated');
      setFormOpen(false);
      setEditingTask(null);
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Failed to update task'),
  });

  const deleteMutation = useDeleteTask({
    onSuccess: () => {
      toast.success('Task deleted');
      setDeleteConfirm(null);
    },
  });

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch } = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'PENDING',
      dueDate: '',
      customerId: '',
    },
  });

  const openCreate = () => {
    setEditingTask(null);
    reset({ title: '', description: '', priority: 'MEDIUM', status: 'PENDING', dueDate: '', customerId: '' });
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    reset({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      customerId: task.customerId || '',
    });
    setFormOpen(true);
  };

  const onSubmit = (formData: TaskForm) => {
    const cleaned = {
      ...formData,
      description: formData.description || undefined,
      dueDate: formData.dueDate || undefined,
      customerId: formData.customerId || undefined,
    };
    if (editingTask) {
      updateMutation.mutate({ id: editingTask.id, data: cleaned });
    } else {
      createMutation.mutate(cleaned);
    }
  };

  const toggleStatus = async (task: Task) => {
    const newStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    updateMutation.mutate({ id: task.id, data: { status: newStatus } });
  };

  const allTasks = data?.data || [];
  const filteredTasks = allTasks.filter((t: any) =>
    !search || t.title.toLowerCase().includes(search.toLowerCase()) ||
    (t.description && t.description.toLowerCase().includes(search.toLowerCase()))
  );

  if (isLoading) return <LoadingScreen text="Loading tasks..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} •
            {filteredTasks.filter((t: any) => t.status !== 'COMPLETED').length} pending
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-1.5" />
          New Task
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search tasks..."
          className="sm:max-w-md"
        />
        <div className="flex gap-1.5 overflow-x-auto scrollbar-thin">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                'px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                statusFilter === f.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-8 h-8" />}
          title="No tasks found"
          description={search || statusFilter !== 'ALL' ? 'Try a different filter' : 'Create your first task to stay organized'}
          action={!search && statusFilter === 'ALL' ? { label: 'Create Task', onClick: openCreate } : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task: any) => (
            <div
              key={task.id}
              className={cn(
                'card p-4 hover:shadow-card-lg transition-shadow group',
                task.status === 'COMPLETED' && 'opacity-75'
              )}
            >
              <div className="flex items-start gap-4">
                <button
                  onClick={() => toggleStatus(task)}
                  className={cn(
                    'mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all',
                    task.status === 'COMPLETED'
                      ? 'bg-success-500 border-success-500 text-white'
                      : 'border-slate-300 hover:border-brand-400'
                  )}
                >
                  {task.status === 'COMPLETED' && (
                    <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={cn(
                            'text-sm font-semibold',
                            task.status === 'COMPLETED' ? 'text-slate-500 line-through' : 'text-slate-900'
                          )}
                        >
                          {task.title}
                        </h3>
                        <PriorityBadge priority={task.priority} />
                        <StatusBadge status={task.status} />
                      </div>
                      {task.description && (
                        <p className="mt-1.5 text-sm text-slate-500 line-clamp-2">{task.description}</p>
                      )}
                      <div className="mt-2 flex items-center gap-4 flex-wrap text-xs text-slate-500">
                        {task.dueDate && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span className={cn(
                              task.status !== 'COMPLETED' && new Date(task.dueDate) < new Date() && 'text-danger-600 font-medium'
                            )}>
                              {formatDueDate(task.dueDate)}
                            </span>
                          </div>
                        )}
                        {task.customer && (
                          <Link
                            to={`/customers/${task.customerId}`}
                            className="flex items-center gap-1.5 hover:text-brand-600 transition-colors"
                          >
                            <Avatar
                              firstName={task.customer.firstName}
                              lastName={task.customer.lastName}
                              size="sm"
                            />
                            <span className="truncate max-w-[200px]">
                              {formatFullName(task.customer.firstName, task.customer.lastName)}
                            </span>
                          </Link>
                        )}
                        {task.opportunity && (
                          <span className="flex items-center gap-1.5">
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[200px]">{task.opportunity.title}</span>
                          </span>
                        )}
                        {task.createdAt && (
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Created {formatDate(task.createdAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(task)}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(task.id)}
                        className="p-1.5 rounded-md hover:bg-danger-50 text-danger-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTask ? 'Edit Task' : 'New Task'}
        description={editingTask ? 'Update task details' : 'Create a new follow-up task'}
        size="lg"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="label">Task Title *</label>
            <input {...register('title')} className="input" placeholder="e.g. Follow up with customer" />
            {errors.title && <p className="mt-1 text-xs text-danger-600">{(errors.title as any).message}</p>}
          </div>

          <div>
            <label className="label">Customer</label>
            <select {...register('customerId')} className="input">
              <option value="">No customer</option>
              {customers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {formatFullName(c.firstName, c.lastName)}
                  {c.company && ` - ${c.company}`}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Priority</label>
              <select {...register('priority')} className="input">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select {...register('status')} className="input">
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input type="date" {...register('dueDate')} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea {...register('description')} className="textarea" placeholder="Notes, context, or details about this task..." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm)}
        title="Delete Task"
        description="This action cannot be undone."
        confirmText="Delete Task"
      />
    </div>
  );
}
