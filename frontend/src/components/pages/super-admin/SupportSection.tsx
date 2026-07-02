'use client';
import { AlertTriangle, CheckCircle2, LifeBuoy, Search, TicketCheck, Trash2 } from 'lucide-react';
import { useState, useMemo, type FormEvent } from 'react';
import { createPlatformSupportTicket, type PlatformBootstrap, type PlatformSession } from '@/lib/api';
import type { SupportPriority, SupportTicket } from '@/lib/domain';
import { Button, Badge, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { supportStatuses, supportPriorities, priorityOptions, priorityTone, ticketTone, readableDate } from './types';

interface SupportSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  canManageSupport: boolean;
  isSubmitting: boolean;
  onUpdateCache: (bootstrap: PlatformBootstrap) => void;
  onUpdateTicket: (ticketId: string, patch: Partial<SupportTicket>) => Promise<void>;
  onDeleteTicket: (ticket: SupportTicket) => void;
  onError: (msg: string) => void;
  onMessage: (msg: string) => void;
}

export function SupportSection({
  bootstrap, session, canManageSupport, isSubmitting,
  onUpdateCache, onUpdateTicket, onDeleteTicket, onError, onMessage,
}: SupportSectionProps) {
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [ticketOrgId, setTicketOrgId] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketPriority, setTicketPriority] = useState<SupportPriority>('Medium');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatus, setTicketStatus] = useState<'All' | SupportTicket['status']>('All');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState<'All' | SupportPriority>('All');

  const organizations = bootstrap.organizations ?? [];
  const supportTickets = bootstrap.supportTickets ?? [];

  const filteredTickets = useMemo(() => {
    const query = ticketSearch.toLowerCase();
    return supportTickets
      .filter((ticket) => ticketStatus === 'All' || ticket.status === ticketStatus)
      .filter((ticket) => ticketPriorityFilter === 'All' || ticket.priority === ticketPriorityFilter)
      .filter((ticket) => (
        (ticket.subject ?? '').toLowerCase().includes(query) ||
        (ticket.orgName ?? '').toLowerCase().includes(query) ||
        (ticket.assignedTo ?? '').toLowerCase().includes(query)
      ));
  }, [supportTickets, ticketPriorityFilter, ticketSearch, ticketStatus]);

  const openTickets = useMemo(
    () => supportTickets.filter((t) => t.status !== 'Resolved'),
    [supportTickets],
  );

  const submitNewTicket = async (event: FormEvent) => {
    event.preventDefault();
    if (!session?.accessToken) return;
    onError('');
    try {
      const response = await createPlatformSupportTicket(session.accessToken, {
        orgId: ticketOrgId || organizations[0]?.id || '',
        subject: ticketSubject,
        priority: ticketPriority,
        assignedTo: bootstrap?.admin?.email,
        channel: 'Portal',
      });
      onUpdateCache(response.bootstrap);
      setShowCreateTicket(false);
      setTicketSubject('');
      setTicketPriority('Medium');
      onMessage('Support ticket created.');
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Could not create support ticket.');
    }
  };

  const supportToolbar = (
    <div className="platform-toolbar" style={{ flexWrap: 'wrap', gap: 6 }}>
      <label className="platform-search" style={{ flex: '1 1 180px' }}>
        <Search size={14} color="var(--text-muted)" />
        <input value={ticketSearch} onChange={(e) => setTicketSearch(e.target.value)} placeholder="Search tickets" />
      </label>
      <select value={ticketStatus} onChange={(e) => setTicketStatus(e.target.value as 'All' | SupportTicket['status'])} style={{ ...controlStyle, width: 120 }}>
        {supportStatuses.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select value={ticketPriorityFilter} onChange={(e) => setTicketPriorityFilter(e.target.value as 'All' | SupportPriority)} style={{ ...controlStyle, width: 120 }}>
        {supportPriorities.map((item) => <option key={item}>{item}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Support</p>
          <h1>Tenant support operations</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Create owner-side support work, assign tickets, change priority, and mark issues resolved.</p>
        </div>
        <Button onClick={() => setShowCreateTicket(true)} disabled={!canManageSupport || !organizations.length}>
          <TicketCheck size={14} /> New ticket
        </Button>
      </div>

      <div className="platform-grid">
        <div className="platform-span-4">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">Open tickets</p>
              <LifeBuoy size={18} color={openTickets.length ? 'var(--warning)' : 'var(--success)'} />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: openTickets.length ? 'var(--warning)' : 'var(--success)' }}>{openTickets.length}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>{supportTickets.length} total</p>
            </div>
          </article>
        </div>
        <div className="platform-span-4">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">Critical</p>
              <AlertTriangle size={18} color="var(--danger)" />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: 'var(--danger)' }}>{supportTickets.filter((t) => t.priority === 'Critical' && t.status !== 'Resolved').length}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>Unresolved critical</p>
            </div>
          </article>
        </div>
        <div className="platform-span-4">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">Resolved</p>
              <CheckCircle2 size={18} color="var(--success)" />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: 'var(--success)' }}>{supportTickets.filter((t) => t.status === 'Resolved').length}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>Closed requests</p>
            </div>
          </article>
        </div>
      </div>

      <section className="platform-panel">
        <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 800 }}>Tickets</p>
            <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>{filteredTickets.length} tickets shown</p>
          </div>
          {supportToolbar}
        </div>
        <div className="platform-table-wrap">
          <table className="platform-table">
            <thead>
              <tr>
                <th>Issue</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned to</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td data-label="Issue">
                    <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{ticket.subject}</p>
                    <p className="platform-muted" style={{ fontSize: 12 }}>{ticket.orgName} &middot; {ticket.channel ?? 'Portal'}</p>
                  </td>
                  <td data-label="Priority">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                      <select value={ticket.priority} disabled={isSubmitting} onChange={(e) => onUpdateTicket(ticket.id, { priority: e.target.value as SupportPriority })} style={{ ...controlStyle, minHeight: 32, width: 100, padding: '5px 8px' }}>
                        {priorityOptions.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </div>
                  </td>
                  <td data-label="Status">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Badge tone={ticketTone(ticket.status)}>{ticket.status}</Badge>
                      <select value={ticket.status} disabled={isSubmitting} onChange={(e) => onUpdateTicket(ticket.id, { status: e.target.value as SupportTicket['status'] })} style={{ ...controlStyle, minHeight: 32, width: 110, padding: '5px 8px' }}>
                        {supportStatuses.filter((s) => s !== 'All').map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </div>
                  </td>
                  <td data-label="Assigned to">
                    <input defaultValue={ticket.assignedTo ?? ''} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (ticket.assignedTo ?? '')) onUpdateTicket(ticket.id, { assignedTo: v }); }} style={{ ...controlStyle, minHeight: 32, width: '100%', padding: '5px 8px' }} placeholder="Assign" />
                  </td>
                  <td data-label="Updated">
                    <span className="platform-muted" style={{ fontSize: 12 }}>{readableDate(ticket.lastUpdatedAt ?? ticket.createdAt)}</span>
                  </td>
                  <td data-label="Actions">
                    <Button variant="danger" disabled={isSubmitting} onClick={() => onDeleteTicket(ticket)}><Trash2 size={14} /></Button>
                  </td>
                </tr>
              ))}
              {!filteredTickets.length && (
                <tr>
                  <td colSpan={6}>
                    <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <LifeBuoy size={28} color="var(--text-muted)" />
                      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>No support tickets</p>
                      <p style={{ fontSize: 13, marginTop: 4 }}>Create a ticket for any tenant that needs owner-side help.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCreateTicket && (
        <Modal title="Create Support Ticket" subtitle="Create owner-side support work for any tenant." onClose={() => setShowCreateTicket(false)}>
          <form onSubmit={submitNewTicket} style={{ display: 'grid', gap: 13 }}>
            <Field label="Tenant">
              <select value={ticketOrgId || organizations[0]?.id || ''} onChange={(e) => setTicketOrgId(e.target.value)} style={controlStyle} required>
                {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
              </select>
            </Field>
            <Field label="Subject"><input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} style={controlStyle} required placeholder="What needs attention?" /></Field>
            <Field label="Priority">
              <select value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value as SupportPriority)} style={controlStyle}>
                {priorityOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowCreateTicket(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>Create ticket</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
