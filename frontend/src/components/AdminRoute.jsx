import React from "react";
import { Navigate, Outlet } from "react-router-dom";

const AdminRoute = () => {
    const user = JSON.parse(localStorage.getItem("user"));

    // 1. Check if user exists
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // 2. Check if user is Admin
    // (We check user.isAdmin - make sure your DB has this field!)
    if (user.isAdmin !== true) {
        return <Navigate to="/" replace />;
    }

    // 3. Authorized! Show the Admin Page
    return <Outlet />;
};

export default AdminRoute;