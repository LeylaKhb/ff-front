// src/admin/adminSections.ts
export type AdminSection = {
    path: string;
    label: string;
    role: string;
};

export const ADMIN_SECTIONS: AdminSection[] = [
    { path: "/admin_page", label: "Админ-панель", role: "ROLE_ADMIN" },

    { path: "/admin/orders", label: "Заказы", role: "ROLE_ADMIN_ORDERS" },

    // { path: "/admin/workers", label: "Сервисные пользователи", role: "ROLE_ADMIN_WORKERS" },
    { path: "/admin/supplies", label: "Поставки", role: "ROLE_ADMIN_SUPPLIES" },
    // { path: "/admin/directions", label: "Направления", role: "ROLE_ADMIN_DIRECTIONS" },
];

export function getRoleNames(roles?: { id: number; name: string }[]) {
    return (roles ?? []).map((r) => r.name);
}

export function getVisibleAdminSections(roleNames: string[]) {
    return ADMIN_SECTIONS.filter((s) => roleNames.includes(s.role));
}
