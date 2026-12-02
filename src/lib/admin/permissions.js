export const ADMIN_PERMISSIONS = [
  { key: "dashboard.view", label: "View dashboard", group: "Overview" },
  { key: "analytics.view", label: "View analytics", group: "Overview" },
  { key: "anime.manage", label: "Manage anime", group: "Content" },
  { key: "episodes.manage", label: "Manage episodes", group: "Content" },
  { key: "genres.manage", label: "Manage genres", group: "Content" },
  { key: "media.manage", label: "Manage media URLs", group: "Content" },
  { key: "seasons.manage", label: "Manage seasons", group: "Content" },
  { key: "schedule.manage", label: "Manage release schedule", group: "Content" },
  { key: "users.manage", label: "Manage users", group: "Community" },
  { key: "reviews.moderate", label: "Moderate reviews", group: "Community" },
  {
    key: "notifications.manage",
    label: "Manage notifications",
    group: "Community",
  },
  { key: "admins.manage", label: "Manage admin accounts", group: "System" },
  {
    key: "settings.website",
    label: "Manage website settings",
    group: "System",
  },
  { key: "activity.view", label: "View activity log", group: "System" },
];

export const ALL_PERMISSION_KEYS = ADMIN_PERMISSIONS.map(
  (permission) => permission.key,
);

export function isKnownPermission(key) {
  return ALL_PERMISSION_KEYS.includes(key);
}

export async function ensureAdminPermissions(prisma) {
  await prisma.$transaction(
    ADMIN_PERMISSIONS.map((permission) =>
      prisma.adminPermission.upsert({
        where: { key: permission.key },
        create: { key: permission.key, label: permission.label },
        update: { label: permission.label },
      }),
    ),
  );
}

export function buildAccess(record) {
  if (!record || record.role !== "ADMIN" || record.isActive === false) {
    return null;
  }

  const isSuper = !record.adminRole;
  const permissions = new Set(
    isSuper
      ? ALL_PERMISSION_KEYS
      : (record.adminRole?.permissions ?? []).map(
          (permission) => permission.key,
        ),
  );

  return {
    isSuper,
    adminRole: record.adminRole
      ? {
          id: record.adminRole.id,
          key: record.adminRole.key,
          name: record.adminRole.name,
        }
      : null,
    permissions,
    has: (key) => isSuper || permissions.has(key),
  };
}
