const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  USER: "user",
};

const PERMISSIONS = {
  // User & Admin Management
  MANAGE_ADMINS: "manage_admins",
  MANAGE_ALL_USERS: "manage_all_users",
  MANAGE_ASSIGNED_USERS: "manage_assigned_users",
  MANAGE_ROLES: "manage_roles",
  SUSPEND_ACCOUNTS: "suspend_accounts",

  // Platform & System
  VIEW_PLATFORM_ANALYTICS: "view_platform_analytics",
  VIEW_TEAM_ANALYTICS: "view_team_analytics",
  VIEW_PERSONAL_ANALYTICS: "view_personal_analytics",
  MANAGE_AI_CONFIG: "manage_ai_config",
  MANAGE_SYSTEM_SETTINGS: "manage_system_settings",
  MANAGE_WORKSPACE_SETTINGS: "manage_workspace_settings",
  VIEW_ALL_AUDIT_LOGS: "view_all_audit_logs",
  VIEW_RELEVANT_AUDIT_LOGS: "view_relevant_audit_logs",
  MONITOR_SYSTEM_HEALTH: "monitor_system_health",

  // Teams, Projects, Tasks
  MANAGE_TEAMS: "manage_teams",
  MANAGE_ALL_PROJECTS: "manage_all_projects",
  CREATE_PROJECTS: "create_projects",
  ASSIGN_TASKS: "assign_tasks",
  MANAGE_ALL_TASKS: "manage_all_tasks",
  MANAGE_PERSONAL_TASKS: "manage_personal_tasks",

  // Collaboration & AI & Notifications
  COLLABORATE: "collaborate",
  USE_AI_ASSISTANT: "use_ai_assistant",
  MANAGE_ANNOUNCEMENTS: "manage_announcements",
  MANAGE_AUTOMATIONS: "manage_automations",
};

const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  [ROLES.ADMIN]: [
    PERMISSIONS.MANAGE_ASSIGNED_USERS,
    PERMISSIONS.MANAGE_TEAMS,
    PERMISSIONS.MANAGE_ALL_PROJECTS,
    PERMISSIONS.CREATE_PROJECTS,
    PERMISSIONS.ASSIGN_TASKS,
    PERMISSIONS.MANAGE_ALL_TASKS,
    PERMISSIONS.MANAGE_PERSONAL_TASKS,
    PERMISSIONS.VIEW_TEAM_ANALYTICS,
    PERMISSIONS.VIEW_PERSONAL_ANALYTICS,
    PERMISSIONS.MANAGE_WORKSPACE_SETTINGS,
    PERMISSIONS.MANAGE_ANNOUNCEMENTS,
    PERMISSIONS.VIEW_RELEVANT_AUDIT_LOGS,
    PERMISSIONS.COLLABORATE,
    PERMISSIONS.USE_AI_ASSISTANT,
    PERMISSIONS.MANAGE_AUTOMATIONS,
  ],
  [ROLES.USER]: [
    PERMISSIONS.MANAGE_PERSONAL_TASKS,
    PERMISSIONS.CREATE_PROJECTS,
    PERMISSIONS.VIEW_PERSONAL_ANALYTICS,
    PERMISSIONS.COLLABORATE,
    PERMISSIONS.USE_AI_ASSISTANT,
  ],
};

/**
 * Normalize legacy or mixed-case role strings into canonical RBAC roles.
 */
const normalizeRole = (role) => {
  if (!role || typeof role !== "string") return ROLES.USER;
  const cleaned = role.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (cleaned === "super_admin" || cleaned === "superadmin") {
    return ROLES.SUPER_ADMIN;
  }
  if (cleaned === "admin" || cleaned === "manager") {
    return ROLES.ADMIN;
  }
  return ROLES.USER;
};

const getPermissionsForRole = (role) => {
  const canonical = normalizeRole(role);
  return ROLE_PERMISSIONS[canonical] || ROLE_PERMISSIONS[ROLES.USER];
};

const hasPermission = (role, permission) => {
  return getPermissionsForRole(role).includes(permission);
};

const isAdminRole = (role) => {
  const canonical = normalizeRole(role);
  return canonical === ROLES.ADMIN || canonical === ROLES.SUPER_ADMIN;
};

module.exports = {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  normalizeRole,
  getPermissionsForRole,
  hasPermission,
  isAdminRole,
};
