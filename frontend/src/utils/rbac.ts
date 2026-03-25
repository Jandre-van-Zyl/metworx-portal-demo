// frontend/src/utils/rbac.ts

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
} | null;

type ItemWithSite = {
  siteId?: string;
  inCareOf?: string;
  status?: string;
};

export function canView(user: User, item?: ItemWithSite): boolean {
  if (!user) return false;
  // All authenticated users can view items
  return true;
}

export function canEdit(user: User, item?: ItemWithSite): boolean {
  if (!user) return false;
  
  // Admins can edit everything
  if (user.role === "admin") return true;
  
  // Site managers can edit items in their sites
  if (user.role === "site_admin") return true;
  
  // Regular users cannot edit
  return false;
}

export function canDelete(user: User, item?: ItemWithSite): boolean {
  if (!user) return false;
  
  // Only admins and site managers can delete
  if (user.role === "admin" || user.role === "site_admin") {
    // Cannot delete if item is checked out
    if (item?.status === "checked_out") return false;
    return true;
  }
  
  return false;
}

export function canCheckout(user: User, item?: ItemWithSite): boolean {
  if (!user) return false;
  
  // All authenticated users can checkout available items
  return item?.status === "available";
}

export function canReturn(user: User, item?: ItemWithSite): boolean {
  if (!user) return false;
  
  // Admins and site managers can return any item
  if (user.role === "admin" || user.role === "site_admin") return true;
  
  // Users can return items they checked out
  return item?.inCareOf === user.id;
}

export function canCreate(user: User): boolean {
  if (!user) return false;
  
  // Only admins and site managers can create items
  return user.role === "admin" || user.role === "site_admin";
}

export function canExport(user: User): boolean {
  if (!user) return false;
  
  // All authenticated users can export
  return true;
}

export function canManageUsers(user: User): boolean {
  if (!user) return false;
  
  // Only admins can manage users
  return user.role === "admin";
}

export function canManageSites(user: User): boolean {
  if (!user) return false;
  
  // Only admins can manage sites
  return user.role === "admin";
}

export function canAccessPlanning(user: User): boolean {
  if (!user) return false;
  
  // All authenticated users can access planning
  return true;
}