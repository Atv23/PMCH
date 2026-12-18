import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  Link,
} from "react-router-dom";

import "./App.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import AppointmentPage from "./pages/AppointmentPage";
import ManageAppointmentPage from "./pages/ManageAppointmentPage";
import StaffPortalPage from "./pages/StaffPortalPage";
import ScrollToSection from "./components/ScrollToSection";
import StaffSessionGuard from "./components/StaffSessionGuard";

function AppLayout() {
  return (
    <>
      <ScrollToSection />

      <div className="app-layout">
        <Header />

        <main className="main-content">
          <StaffSessionGuard />
          <Outlet />
        </main>

        <Footer />
      </div>
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <HomePage />,
      },
      {
        path: "/appointment",
        element: <AppointmentPage />,
      },
      {
        path: "/appointment/manage",
        element: <ManageAppointmentPage />,
      },
      {
        path: "/staff",
        element: <StaffPortalPage />,
      },
      {
        path: "*",
        element: (
          <section className="container not-found">
            <h1>Page not found</h1>
            <Link to="/" className="primary-button">
              Return to Home
            </Link>
          </section>
        ),
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
