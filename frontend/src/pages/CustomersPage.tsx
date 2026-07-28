import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Filter, X, Building, Globe, Mail, Phone, MapPin, Tag } from 'lucide-react';
import { toast } from 'sonner';
import {
  useCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from '@/hooks/useApi';
import { LoadingScreen, EmptyState, SearchInput } from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatFullName, formatDate, cn } from '@/lib/utils';
import { Customer } from '@/types';
import { useNavigate } from 'react-router-dom';

const customerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  company: z.string().optional(),
  jobTitle: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  country: z.string().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

type CustomerForm = z.infer<typeof customerSchema>;

export default function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');

  const { data, isLoading } = useCustomers({
    page,
    limit: 25,
    search: search || undefined,
  });

  const createMutation = useCreateCustomer({
    onSuccess: () => {
      toast.success('Customer created');
      setFormOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create customer');
    },
  });

  const updateMutation = useUpdateCustomer({
    onSuccess: () => {
      toast.success('Customer updated');
      setFormOpen(false);
      setEditingCustomer(null);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to update customer');
    },
  });

  const deleteMutation = useDeleteCustomer({
    onSuccess: () => {
      toast.success('Customer deleted');
      setDeleteConfirm(null);
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
    defaultValues: editingCustomer || {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      company: '',
      jobTitle: '',
      website: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      notes: '',
      tags: [],
    },
  });

  const openCreate = () => {
    setEditingCustomer(null);
    reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      company: '',
      jobTitle: '',
      website: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      notes: '',
      tags: [],
    });
    setFormOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    reset({
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email || '',
      phone: customer.phone || '',
      company: customer.company || '',
      jobTitle: customer.jobTitle || '',
      website: customer.website || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      zipCode: customer.zipCode || '',
      country: customer.country || '',
      notes: customer.notes || '',
      tags: customer.tags || [],
    });
    setFormOpen(true);
  };

  const onSubmit = (formData: CustomerForm) => {
    const cleaned = {
      ...formData,
      email: formData.email || undefined,
      tags: formData.tags || [],
    };

    if (editingCustomer) {
      updateMutation.mutate({ id: editingCustomer.id, data: cleaned });
    } else {
      createMutation.mutate(cleaned);
    }
  };

  const addTag = () => {
    if (!tagInput.trim()) return;
    const currentTags = watch('tags') || [];
    if (!currentTags.includes(tagInput.trim())) {
      setValue('tags', [...currentTags, tagInput.trim()]);
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    const currentTags = watch('tags') || [];
    setValue(
      'tags',
      currentTags.filter((t) => t !== tag)
    );
  };

  const customers = data?.data || [];
  const pagination = data?.pagination;

  if (isLoading) {
    return <LoadingScreen text="Loading customers..." />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and organize your customer relationships
            {pagination && (
              <span className="ml-2">• {pagination.total} total</span>
            )}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-1.5" />
          New Customer
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name, email, company..."
          className="sm:max-w-md"
        />
        <button className="btn-secondary sm:w-auto">
          <Filter className="w-4 h-4 mr-1.5" />
          Filters
        </button>
      </div>

      {customers.length === 0 ? (
        <EmptyState
          title="No customers found"
          description={search ? 'Try a different search term' : 'Add your first customer to get started'}
          action={
            search
              ? undefined
              : { label: 'Add Customer', onClick: openCreate }
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3">
                      Customer
                    </th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3 hidden md:table-cell">
                      Contact
                    </th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3 hidden lg:table-cell">
                      Pipeline
                    </th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3 hidden lg:table-cell">
                      Created
                    </th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((customer: any) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/customers/${customer.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            firstName={customer.firstName}
                            lastName={customer.lastName}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {formatFullName(customer.firstName, customer.lastName)}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {customer.company && (
                                <span className="text-xs text-slate-500 truncate">
                                  <Building className="w-3 h-3 inline mr-1 -mt-0.5" />
                                  {customer.company}
                                </span>
                              )}
                              {customer.jobTitle && customer.company && (
                                <span className="text-slate-300">•</span>
                              )}
                              {customer.jobTitle && (
                                <span className="text-xs text-slate-400 truncate">{customer.jobTitle}</span>
                              )}
                            </div>
                            {customer.tags?.length > 0 && (
                              <div className="flex gap-1 mt-1.5 flex-wrap">
                                {customer.tags.slice(0, 2).map((tag: string) => (
                                  <Badge key={tag} variant="primary">
                                    <Tag className="w-3 h-3 mr-0.5" />
                                    {tag}
                                  </Badge>
                                ))}
                                {customer.tags.length > 2 && (
                                  <Badge variant="slate">+{customer.tags.length - 2}</Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell">
                        <div className="space-y-1 text-xs">
                          {customer.email && (
                            <div className="flex items-center gap-2 text-slate-600">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              <span className="truncate max-w-[200px]">{customer.email}</span>
                            </div>
                          )}
                          {customer.phone && (
                            <div className="flex items-center gap-2 text-slate-600">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{customer.phone}</span>
                            </div>
                          )}
                          {!customer.email && !customer.phone && (
                            <span className="text-xs text-slate-400 italic">No contact info</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        {customer.opportunities && customer.opportunities.length > 0 ? (
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {formatCurrency(
                                customer.opportunities.reduce(
                                  (sum: number, o: any) => sum + Number(o.value),
                                  0
                                )
                              )}
                            </p>
                            <p className="text-xs text-slate-500">
                              {customer.opportunities.length} deal{customer.opportunities.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No deals</span>
                        )}
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <span className="text-sm text-slate-600">{formatDate(customer.createdAt)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => navigate(`/customers/${customer.id}`)}
                            className="btn-ghost btn-sm"
                          >
                            View
                          </button>
                          <button
                            onClick={() => openEdit(customer)}
                            className="btn-ghost btn-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(customer.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing {page} of {pagination.pages} pages
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary btn-sm"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  disabled={page === pagination.pages}
                  className="btn-secondary btn-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCustomer ? 'Edit Customer' : 'New Customer'}
        description={editingCustomer ? 'Update customer information' : 'Add a new customer to your CRM'}
        size="xl"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {editingCustomer ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">First Name *</label>
              <input {...register('firstName')} className="input" placeholder="John" />
              {errors.firstName && <p className="mt-1 text-xs text-danger-600">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="label">Last Name *</label>
              <input {...register('lastName')} className="input" placeholder="Doe" />
              {errors.lastName && <p className="mt-1 text-xs text-danger-600">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">
                <Mail className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Email
              </label>
              <input type="email" {...register('email')} className="input" placeholder="john@company.com" />
              {errors.email && <p className="mt-1 text-xs text-danger-600">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">
                <Phone className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Phone
              </label>
              <input {...register('phone')} className="input" placeholder="+1 555-0100" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">
                <Building className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Company
              </label>
              <input {...register('company')} className="input" placeholder="Acme Inc." />
            </div>
            <div>
              <label className="label">Job Title</label>
              <input {...register('jobTitle')} className="input" placeholder="CEO" />
            </div>
          </div>

          <div>
            <label className="label">
              <Globe className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Website
            </label>
            <input {...register('website')} className="input" placeholder="https://company.com" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">City</label>
              <input {...register('city')} className="input" placeholder="San Francisco" />
            </div>
            <div>
              <label className="label">State / Region</label>
              <input {...register('state')} className="input" placeholder="CA" />
            </div>
            <div>
              <label className="label">ZIP / Postal Code</label>
              <input {...register('zipCode')} className="input" placeholder="94105" />
            </div>
          </div>

          <div>
            <label className="label">
              <MapPin className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Country
            </label>
            <input {...register('country')} className="input" placeholder="United States" />
          </div>

          <div>
            <label className="label">Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="input flex-1"
                placeholder="Type a tag and press Enter"
              />
              <button type="button" onClick={addTag} className="btn-secondary">
                Add
              </button>
            </div>
            {(watch('tags') || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(watch('tags') || []).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-medium border border-brand-100"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="ml-0.5 hover:text-brand-900"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea
              {...register('notes')}
              className="textarea min-h-[100px]"
              placeholder="Any additional notes about this customer..."
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm)}
        title="Delete Customer"
        description="This action cannot be undone. All related conversations, opportunities, and tasks will also be deleted."
        confirmText={deleteMutation.isPending ? 'Deleting...' : 'Delete Customer'}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
