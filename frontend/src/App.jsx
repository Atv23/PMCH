import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import "./App.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import AppointmentPage from "./pages/AppointmentPage";
import ManageAppointmentPage from "./pages/ManageAppointmentPage";
import StaffPortalPage from "./pages/StaffPortalPage";
import ScrollToSection from "./components/ScrollToSection";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToSection />
      <div className="app-layout">
        <Header />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/appointment" element={<AppointmentPage />} />
            <Route
              path="/appointment/manage"
              element={<ManageAppointmentPage />}
            />
            <Route path="/staff" element={<StaffPortalPage />} />
            <Route
              path="*"
              element={
                <section className="container not-found">
                  <h1>Page not found</h1>
                  <Link to="/" className="primary-button">
                    Return to Home
                  </Link>
                </section>
              }
            />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}
