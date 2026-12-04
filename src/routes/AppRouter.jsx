import { BrowserRouter, useRoutes } from "react-router-dom";

import PublicRoutes from "./PublicRoutes";
import ProtectedRoutes from "./ProtectedRoutes";
import NotFound from "./NotFound";
import EnquiryRoute from "./EnquiryRoute"; // ✅ new

import dashboardRoutes from "./DashboardRoutes";
import masterRoutes from "./MasterRoutes";
import salesRoutes from "./SalesRoutes";
import setupRoutes from "./setupRoutes";
import settingsRoutes from "./SettingsRoutes";

const routes = [
  { path: "/login", element: <PublicRoutes /> },

  // ✅ Smart route — handles both public + authenticated states
  { path: "/enquiry", element: <EnquiryRoute /> },

  {
    element: <ProtectedRoutes />,
    children: [
      ...dashboardRoutes,
      ...masterRoutes,
      // ⚠️ REMOVE "/enquiry" from salesRoutes.js — see step 3
      ...salesRoutes,
      ...setupRoutes,
      ...settingsRoutes,
      { path: "*", element: <NotFound /> },
    ],
  },
];

function RouteRenderer() {
  return useRoutes(routes);
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <RouteRenderer />
    </BrowserRouter>
  );
}