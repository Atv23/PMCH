import { useLanguage } from "./i18n/useLanguage";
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
import AboutPage from "./pages/AboutPage";
import { specialities } from "./config/specialities";
import { branches } from "./config/hospital";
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
        path: "/about",
        element: <AboutPage />,
      },
      ...branches.map(branch => ({
        path: "/branches/" + branch.id,
        lazy: async () => {
          const { default: BranchPage } = await import("./pages/BranchPage");
          return { element: <BranchPage key={branch.id} branch={branch} /> };
        },
      })),
      ...["", ...specialities.map(({ id }) => "/" + id), "/mother-care/infertility"]
        .map(suffix => ({
          path: "/specialities" + suffix,
          lazy: async () => ({ Component: (await import("./pages/SpecialitiesPage")).default }),
        })),
      {
        path: "/doctors",
        lazy: async () => ({ Component: (await import("./pages/DoctorsPage")).default }),
      },
      {
        path: "/facilities",
        lazy: async () => ({ Component: (await import("./pages/FacilitiesPage")).default }),
      },
      {
        path: "/gallery",
        lazy: async () => ({ Component: (await import("./pages/GalleryPage")).default }),
      },
      {
        path: "/careers",
        lazy: async () => ({ Component: (await import("./pages/CareersPage")).default }),
      },
      {
        path: "/contact",
        lazy: async () => ({ Component: (await import("./pages/ContactPage")).default }),
      },
      {
        path: "/news",
        lazy: async () => ({ Component: (await import("./pages/NewsPage")).default }),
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
        element: <NotFound />,
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}

function NotFound() {
  const { t } = useLanguage();
  return (
    <section className="container not-found">
      <h1>{t("Page not found")}</h1>
      <Link to="/" className="primary-button">
        {t("Return to Home")}
      </Link>
    </section>
  );
}
