import apiRoutes from '../routes/api/apiRoutes';
import { apiRequest } from './http';

const SESSION_KEYS = [
    'auth_token',
    'access_token',
    'user_role',
    'api_role',
    'user_permissions',
    'name',
    'email',
    'username',
    'account',
    'temp_user_email',
    'mfa_token',
];

export function mapApiRole(role, roleLabel) {
    if (role === 'DISTRIBUTOR_ADMIN') return 'distributor_admin';
    if (roleLabel === 'super_admin' || roleLabel === 'admin' || roleLabel === 'manager') {
        return roleLabel;
    }
    if (role === 'SUPER_ADMIN') return 'super_admin';
    if (role === 'OWNER') return 'admin';
    return 'manager';
}

export function toPermissionMap(me) {
    const map = {};

    if (me?.modules && typeof me.modules === 'object') {
        Object.entries(me.modules).forEach(([moduleName, actions]) => {
            map[moduleName] = {};
            (Array.isArray(actions) ? actions : []).forEach((action) => {
                map[moduleName][action] = true;
            });
        });
    }

    (Array.isArray(me?.permissions) ? me.permissions : []).forEach((permission) => {
        const [moduleName, action = 'view'] = String(permission).split('.');
        if (!moduleName) return;
        map[moduleName] = map[moduleName] || {};
        map[moduleName][action] = true;
    });

    return map;
}

export function persistSession(me) {
    if (!me) return;

    localStorage.removeItem('auth_token');
    localStorage.removeItem('access_token');
    localStorage.setItem('user_role', mapApiRole(me.role, me.roleLabel));
    localStorage.setItem('api_role', me.role || '');
    localStorage.setItem('user_permissions', JSON.stringify(toPermissionMap(me)));
    localStorage.setItem('name', me.fullName || '');
    localStorage.setItem('email', me.email || '');
    localStorage.setItem('account', me.accountType || '');
}

export function clearSession() {
    SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
}

export function getCachedRole() {
    return localStorage.getItem('user_role');
}

export async function loadSession() {
    try {
        const me = await apiRequest(apiRoutes.authMe);
        persistSession(me);
        return me;
    } catch (error) {
        if (error.status === 401) {
            clearSession();
            return null;
        }
        throw error;
    }
}

export async function logoutSession() {
    try {
        await apiRequest(apiRoutes.logout, { method: 'POST' });
    } finally {
        clearSession();
    }
}

export function redirectAfterLogin(navigate, goToAdminHome, getTenantHomePath) {
    const role = getCachedRole();
    if (role === 'super_admin') {
        goToAdminHome(navigate);
        return;
    }
    if (role === 'distributor_admin') {
        navigate('/');
        return;
    }
    navigate(getTenantHomePath());
}
