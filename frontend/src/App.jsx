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
import { specialities } from "./config/specialities";
import { branches } from "./config/hospital";
import ScrollToSection from "./components/ScrollToSection";
import StaffSessionGuard from "./components/StaffSessionGuard";

function AppLayout() {
  const { t } = useLanguage();
  return (
    <>
      <ScrollToSection />

      <div className="app-layout">
        <a className="skip-main" href="#main-content">{t("skip.main")}</a>
        <Header />

        <main id="main-content" tabIndex={-1} className="main-content">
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
        lazy: async () => ({ Component: (await import("./pages/AboutPage")).default }),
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
        lazy: async () => ({ Component: (await import("./pages/AppointmentPage")).default }),
      },
      {
        path: "/appointment/manage",
        lazy: async () => ({ Component: (await import("./pages/ManageAppointmentPage")).default }),
      },
      {
        path: "/staff",
        lazy: async () => ({ Component: (await import("./pages/StaffPortalPage")).default }),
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
