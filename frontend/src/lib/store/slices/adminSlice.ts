import { addAudit, makeId, roleCan, nowStamp, today, permissionsForRole } from './dataHelpers';
import { createRoleInBackend, patchRoleInBackend, deleteRoleInBackend, inviteUserInBackend, patchUserRoleInBackend, patchBillingPlanInBackend } from '@/lib/api';
import { isPaidPlan, planLimits, systemWorkspaceRoles } from '@/lib/domain';
import type { Branch, Department, CostCenterRecord, TeamMember, WorkspaceRole, BillingRecord, UserRole } from '@/lib/domain';
import type { AppState } from '../index';
import type { RoleInput } from './dataSlice';

type SetFn = (partial: AppState | Partial<AppState> | ((state: AppState) => AppState | Partial<AppState>)) => void;
type GetFn = () => AppState;

export const createAdminSlice = (set: SetFn, get: GetFn) => ({
  plan: 'free',
  billingCycle: 'monthly',
  trialEndsAt: '',
  businesses: [],
  activeBusinessId: '',
  teamMembers: [],
  roleDefinitions: systemWorkspaceRoles,
  billingHistory: [],
  platformOrganizations: [],
  featureFlags: [],
  branches: [],
  departments: [],
  costCenterRecords: [],
  upgradePlan: (gateway: BillingRecord['gateway'], cycle: 'monthly' | 'annual') => {
    const current = get();
    if (!roleCan(current.roleDefinitions, current.currentUser.role, 'billing.manage')) {
      set({ lastNotice: 'You need Manage billing permission to change plans.' });
      return;
    }
    const amount = cycle === 'annual' ? 14990 : 1499;
    const record: BillingRecord = {
      id: makeId('INV'),
      description: `Pro plan ${cycle} subscription`,
      gateway,
      amount,
      date: today(),
      status: 'Paid',
    };
    set((state) => ({
      plan: 'pro',
      billingCycle: cycle,
      billingHistory: [record, ...state.billingHistory],
      auditLogs: addAudit(state, 'Upgraded subscription', 'Billing', `Pro ${cycle} plan activated via ${gateway}.`),
      lastNotice: 'Pro plan activated. All premium features are unlocked.',
    }));
    void patchBillingPlanInBackend({ plan: 'pro', billingCycle: cycle, record })
      .then((response) => set({
        plan: response.bootstrap.plan,
        billingCycle: response.bootstrap.billingCycle,
        billingHistory: response.bootstrap.billingHistory,
      }))
      .catch(() => undefined);
  },
  downgradePlan: () => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'billing.manage')) {
      set({ lastNotice: 'You need Manage billing permission to change plans.' });
      return;
    }
    set((current) => ({
      plan: 'free',
      billingCycle: 'monthly',
      auditLogs: addAudit(current, 'Downgraded subscription', 'Billing', 'Account returned to Free plan.'),
      lastNotice: 'Account downgraded to Free plan.',
    }));
    void patchBillingPlanInBackend({ plan: 'free', billingCycle: 'monthly' })
      .then((response) => set({
        plan: response.bootstrap.plan,
        billingCycle: response.bootstrap.billingCycle,
        billingHistory: response.bootstrap.billingHistory,
      }))
      .catch(() => undefined);
  },
  inviteUser: (name: string, email: string, role: UserRole) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.invite')) {
      set({ lastNotice: 'You need Invite users permission to add team members.' });
      return false;
    }
    const activeSeats = state.teamMembers.filter((member) => member.status === 'Active' || member.status === 'Invited').length;
    if (!isPaidPlan(state.plan) && activeSeats >= planLimits[state.plan].teamSeats) {
      set({ lastNotice: 'Team access is available on Pro. Free plan includes one owner seat.' });
      return false;
    }
    const roleDefinition = state.roleDefinitions.find((item) => item.name === role);
    const member: TeamMember = {
      id: makeId('USR'),
      name: name.trim(),
      email: email.trim(),
      role,
      roleId: roleDefinition?.id,
      permissions: roleDefinition?.permissions,
      status: 'Invited',
      lastActive: 'Pending invite',
    };

    set((current) => ({
      teamMembers: [
        ...current.teamMembers,
        member,
      ],
      auditLogs: addAudit(current, 'Invited user', 'Team', `${email} invited as ${role}.`),
      lastNotice: `${email} invited.`,
    }));
    void inviteUserInBackend(member).catch(() => undefined);
    return true;
  },
  updateUserRole: (userId: string, role: UserRole) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.manage')) {
      set({ lastNotice: 'You need Manage users permission to change roles.' });
      return;
    }
    const roleDefinition = state.roleDefinitions.find((item) => item.name === role);
    set((current) => ({
      teamMembers: current.teamMembers.map((member) => (
        member.id === userId ? { ...member, role, roleId: roleDefinition?.id, permissions: roleDefinition?.permissions } : member
      )),
      auditLogs: addAudit(current, 'Changed user role', 'Team', `${userId} changed to ${role}.`),
      lastNotice: 'Role updated.',
    }));
    void patchUserRoleInBackend(userId, role).catch(() => undefined);
  },
  removeUser: (userId: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.manage')) {
      set({ lastNotice: 'You need Manage users permission to remove team members.' });
      return;
    }
    set((current) => ({
      teamMembers: current.teamMembers.filter((member) => member.id !== userId || member.role === 'Owner'),
      auditLogs: addAudit(current, 'Removed user', 'Team', `${userId} removed from team.`),
      lastNotice: 'Team member removed.',
    }));
  },
  createRole: (input: RoleInput) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to create roles.' });
      return false;
    }
    const name = input.name.trim();
    if (!name || !input.permissions.length) {
      set({ lastNotice: 'Role needs a name and at least one permission.' });
      return false;
    }
    if (state.roleDefinitions.some((role) => role.name.toLowerCase() === name.toLowerCase())) {
      set({ lastNotice: 'A role with that name already exists.' });
      return false;
    }
    const role: WorkspaceRole = {
      id: makeId('ROLE'),
      name,
      description: input.description.trim() || `${name} workspace access.`,
      permissions: input.permissions,
      systemRole: false,
      createdAt: nowStamp(),
    };
    set((current) => ({
      roleDefinitions: [...current.roleDefinitions, role],
      auditLogs: addAudit(current, 'Created role', 'Team', `${role.name} role created with ${role.permissions.length} permissions.`),
      lastNotice: `${role.name} role created.`,
    }));
    void createRoleInBackend(role).catch(() => undefined);
    return true;
  },
  updateRole: (roleId: string, patch: Partial<WorkspaceRole>) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to edit roles.' });
      return;
    }
    const existing = state.roleDefinitions.find((role) => role.id === roleId);
    if (!existing || existing.name === 'Owner') {
      set({ lastNotice: 'Owner role cannot be edited here.' });
      return;
    }
    set((current) => ({
      roleDefinitions: current.roleDefinitions.map((role) => (
        role.id === roleId ? { ...role, ...patch, name: role.systemRole ? role.name : patch.name ?? role.name } : role
      )),
      teamMembers: patch.name
        ? current.teamMembers.map((member) => (
            member.role === existing.name ? { ...member, role: patch.name as string } : member
          ))
        : current.teamMembers,
      auditLogs: addAudit(current, 'Updated role', 'Team', `${existing.name} role permissions changed.`),
      lastNotice: `${existing.name} role updated.`,
    }));
    void patchRoleInBackend(roleId, patch).catch(() => undefined);
  },
  deleteRole: (roleId: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to delete roles.' });
      return false;
    }
    const role = state.roleDefinitions.find((item) => item.id === roleId);
    if (!role || role.systemRole) {
      set({ lastNotice: 'System roles cannot be deleted.' });
      return false;
    }
    set((current) => ({
      roleDefinitions: current.roleDefinitions.filter((item) => item.id !== roleId),
      teamMembers: current.teamMembers.map((member) => (
        member.role === role.name ? { ...member, role: 'Staff', roleId: 'role-staff', permissions: permissionsForRole(current.roleDefinitions, 'Staff') } : member
      )),
      auditLogs: addAudit(current, 'Deleted role', 'Team', `${role.name} role deleted. Users moved to Staff.`),
      lastNotice: `${role.name} role deleted.`,
    }));
    void deleteRoleInBackend(roleId).catch(() => undefined);
    return true;
  },
  addBranch: (branchData: Omit<Branch, 'id' | 'createdAt'>) => {
    const state = get();
    const branch: Branch = { ...branchData, id: makeId('BR'), createdAt: nowStamp() };
    set({ branches: [...state.branches, branch], lastNotice: 'Branch added: ' + branch.name });
    return branch;
  },
  updateBranch: (branchId: string, patch: Partial<Branch>) => {
    const state = get();
    set({ branches: state.branches.map(b => b.id === branchId ? { ...b, ...patch } : b), lastNotice: 'Branch updated' });
  },
  deleteBranch: (branchId: string) => {
    const state = get();
    set({ branches: state.branches.filter(b => b.id !== branchId), lastNotice: 'Branch deleted' });
    return true;
  },
  addDepartment: (deptData: Omit<Department, 'id' | 'createdAt'>) => {
    const state = get();
    const dept: Department = { ...deptData, id: makeId('DEPT'), createdAt: nowStamp() };
    set({ departments: [...state.departments, dept], lastNotice: 'Department added: ' + dept.name });
    return dept;
  },
  updateDepartment: (deptId: string, patch: Partial<Department>) => {
    const state = get();
    set({ departments: state.departments.map(d => d.id === deptId ? { ...d, ...patch } : d), lastNotice: 'Department updated' });
  },
  deleteDepartment: (deptId: string) => {
    const state = get();
    set({ departments: state.departments.filter(d => d.id !== deptId), lastNotice: 'Department deleted' });
    return true;
  },
  addCostCenterRecord: (ccData: Omit<CostCenterRecord, 'id' | 'createdAt'>) => {
    const state = get();
    const cc: CostCenterRecord = { ...ccData, id: makeId('CC'), createdAt: nowStamp() };
    set({ costCenterRecords: [...state.costCenterRecords, cc], lastNotice: 'Cost Center added: ' + cc.name });
    return cc;
  },
  updateCostCenterRecord: (ccId: string, patch: Partial<CostCenterRecord>) => {
    const state = get();
    set({ costCenterRecords: state.costCenterRecords.map(c => c.id === ccId ? { ...c, ...patch } : c), lastNotice: 'Cost Center updated' });
  },
  deleteCostCenterRecord: (ccId: string) => {
    const state = get();
    set({ costCenterRecords: state.costCenterRecords.filter(c => c.id !== ccId), lastNotice: 'Cost Center deleted' });
    return true;
  },
});
