// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan } from './dataHelpers';
import { createDocumentInBackend, patchDocumentInBackend, deleteDocumentInBackend, createReminderTemplateInBackend, patchReminderTemplateInBackend, deleteReminderTemplateInBackend, createReminderLogInBackend, patchReminderLogInBackend, deleteReminderLogInBackend, patchSyncOperationInBackend, deleteSyncOperationInBackend } from '@/lib/api';
import type { DocumentAttachment, ReminderTemplate, ReminderLog } from '@/lib/domain';

export const createCommunicationsSlice = (set: SetFn, get: GetFn) => ({
  documents: [],
  billScans: [],
  reminderTemplates: [],
  reminderLogs: [],
  syncOperations: [],
  supportTickets: [],
  addDocument: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to upload bills.' });
      return false;
    }
    const document: DocumentAttachment = {
      id: makeId('DOC'),
      name: input.name.trim() || input.fileName,
      recordType: input.recordType,
      recordId: input.recordId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
      dataUrl: input.dataUrl,
      uploadedBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => ({
      documents: [document, ...current.documents],
      auditLogs: addAudit(current, 'Uploaded document', 'Documents', document.name),
      lastNotice: 'Document saved.',
    }));
    void createDocumentInBackend(document).catch(() => undefined);
    return true;
  },
  updateDocument: (documentId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to edit files.' });
      return;
    }
    set((current) => ({
      documents: current.documents.map((document) => (
        document.id === documentId ? { ...document, ...patch } : document
      )),
      auditLogs: addAudit(current, 'Updated document', 'Documents', documentId),
      lastNotice: 'Document updated.',
    }));
    void patchDocumentInBackend(documentId, patch).catch(() => undefined);
  },
  deleteDocument: (documentId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to delete files.' });
      return false;
    }
    set((current) => ({
      documents: current.documents.filter((document) => document.id !== documentId),
      auditLogs: addAudit(current, 'Deleted document', 'Documents', documentId),
      lastNotice: 'Document deleted.',
    }));
    void deleteDocumentInBackend(documentId).catch(() => undefined);
    return true;
  },
  createReminderTemplate: (template) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to create templates.' });
      return false;
    }
    const record: ReminderTemplate = { ...template, id: makeId('RMT') };
    set((current) => ({
      reminderTemplates: [record, ...current.reminderTemplates],
      auditLogs: addAudit(current, 'Created reminder template', 'Reminders', record.name),
      lastNotice: 'Reminder template saved.',
    }));
    void createReminderTemplateInBackend(record).catch(() => undefined);
    return true;
  },
  updateReminderTemplate: (templateId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to edit templates.' });
      return;
    }
    set((current) => ({
      reminderTemplates: current.reminderTemplates.map((template) => (
        template.id === templateId ? { ...template, ...patch } : template
      )),
      auditLogs: addAudit(current, 'Updated reminder template', 'Reminders', templateId),
      lastNotice: 'Reminder template updated.',
    }));
    void patchReminderTemplateInBackend(templateId, patch).catch(() => undefined);
  },
  deleteReminderTemplate: (templateId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to delete templates.' });
      return false;
    }
    set((current) => ({
      reminderTemplates: current.reminderTemplates.filter((template) => template.id !== templateId),
      auditLogs: addAudit(current, 'Deleted reminder template', 'Reminders', templateId),
      lastNotice: 'Reminder template deleted.',
    }));
    void deleteReminderTemplateInBackend(templateId).catch(() => undefined);
    return true;
  },
  sendReminder: (partyId, channel, message, amount, dueDate) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to send reminders.' });
      return false;
    }
    const party = state.parties.find((item) => item.id === partyId);
    if (!party) return false;
    const log: ReminderLog = {
      id: makeId('RML'),
      partyId,
      partyName: party.name,
      channel,
      message,
      amount,
      dueDate,
      status: channel === 'Manual' ? 'Draft' : 'Sent',
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => ({
      reminderLogs: [log, ...current.reminderLogs],
      auditLogs: addAudit(current, 'Created reminder', 'Reminders', `${party.name}: ${channel}.`),
      lastNotice: channel === 'WhatsApp' ? 'Reminder saved. Open WhatsApp link from the reminder list.' : 'Reminder saved.',
    }));
    void createReminderLogInBackend(log).catch(() => undefined);
    return true;
  },
  updateReminderLog: (logId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to edit reminders.' });
      return;
    }
    set((current) => ({
      reminderLogs: current.reminderLogs.map((log) => (
        log.id === logId ? { ...log, ...patch } : log
      )),
      auditLogs: addAudit(current, 'Updated reminder', 'Reminders', logId),
      lastNotice: 'Reminder updated.',
    }));
    void patchReminderLogInBackend(logId, patch).catch(() => undefined);
  },
  deleteReminderLog: (logId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to delete reminders.' });
      return false;
    }
    set((current) => ({
      reminderLogs: current.reminderLogs.filter((log) => log.id !== logId),
      auditLogs: addAudit(current, 'Deleted reminder', 'Reminders', logId),
      lastNotice: 'Reminder deleted.',
    }));
    void deleteReminderLogInBackend(logId).catch(() => undefined);
    return true;
  },
  queueSyncOperation: (operation) => set((state) => ({
    syncOperations: [{
      ...operation,
      id: makeId('SYN'),
      status: 'Pending',
      createdAt: nowStamp(),
    }, ...state.syncOperations],
  })),
  updateSyncOperation: (operationId, patch) => {
    set((current) => ({
      syncOperations: current.syncOperations.map((operation) => (
        operation.id === operationId ? { ...operation, ...patch } : operation
      )),
      auditLogs: addAudit(current, 'Updated sync operation', 'Sync', operationId),
      lastNotice: 'Sync operation updated.',
    }));
    void patchSyncOperationInBackend(operationId, patch).catch(() => undefined);
  },
  deleteSyncOperation: (operationId) => {
    set((current) => ({
      syncOperations: current.syncOperations.filter((operation) => operation.id !== operationId),
      auditLogs: addAudit(current, 'Deleted sync operation', 'Sync', operationId),
      lastNotice: 'Sync operation deleted.',
    }));
    void deleteSyncOperationInBackend(operationId).catch(() => undefined);
    return true;
  },
});
