import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getAdminDashboardPath } from "../constants/DomainRoutes";
import { getTenantHomePath, hasPermission } from "./roleBasedAccess";
import { getCachedRole, loadSession } from "../api/session";

const ProtectedRoute = ({ element, allowedRoles, requiredPermissions }) => {
    const { pathname } = useLocation();
    const [status, setStatus] = useState("loading");
    const [userRole, setUserRole] = useState(getCachedRole());
    const isAdminArea = pathname.startsWith("/admin");

    const roleRedirects = {
        super_admin: getAdminDashboardPath(),
        admin: "/dashboard",
        manager: getTenantHomePath(),
    };

    useEffect(() => {
        let cancelled = false;

        loadSession()
            .then((me) => {
                if (cancelled) return;
                if (!me) {
                    setStatus("guest");
                    return;
                }
                setUserRole(getCachedRole());
                setStatus("ready");
            })
            .catch(() => {
                if (!cancelled) setStatus("guest");
            });

        return () => {
            cancelled = true;
        };
    }, [pathname]);

    if (status === "loading") {
        return null;
    }

    if (status !== "ready") {
        return <Navigate to="/" replace />;
    }

    if (userRole === "distributor_admin") {
        return <Navigate to="/" replace />;
    }

    if (isAdminArea && userRole !== "super_admin") {
        return <Navigate to="/dashboard" replace />;
    }

    if (!isAdminArea && userRole === "super_admin") {
        return <Navigate to={getAdminDashboardPath()} replace />;
    }

    if (!allowedRoles.includes(userRole)) {
        if (userRole === "super_admin") {
            return <Navigate to={getAdminDashboardPath()} replace />;
        }
        return <Navigate to={roleRedirects[userRole] || "/"} replace />;
    }

    if (requiredPermissions?.length && !hasPermission(requiredPermissions)) {
        return <Navigate to={roleRedirects[userRole] || getTenantHomePath()} replace />;
    }

    return element;
};

export default ProtectedRoute;
