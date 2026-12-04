// src/routes/EnquiryRoute.jsx
import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import Layout from "../components/Layout/Layout";
import Enquiry from "../components/sales/Enquiry/Enquiry";

/**
 * Smart /enquiry route:
 *  - Not logged in  → standalone public Enquiry (no sidebar)
 *  - Logged in      → Enquiry wrapped in the normal Layout (sidebar + header)
 */
export default function EnquiryRoute() {
    const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

    if (isAuthenticated) {
        // Render inside the normal layout — same chrome as protected pages
        return (
            <Layout>
                <Enquiry />
            </Layout>
        );
    }

    // Public standalone screen
    return <Enquiry />;
}