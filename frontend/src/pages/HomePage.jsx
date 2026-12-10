import { Link } from "react-router-dom";
import { hospital } from "../config/hospital";
import CareSections from "../components/CareSections";
import HospitalHighlights from "../components/HospitalHighlights";
import HospitalContact from "../components/HospitalContact";
import "./HomePage.css";

export default function HomePage() {
  return (
    <>
      <section className="home-hero">
      <div className="hero-image" aria-hidden="true">
        <img src="/home/hero.jpg" alt="" />
      </div>

      <div className="container hero-container">
        <div className="hero-content">
          <h1>
            Caring for Mothers.
            <br />
            Nurturing Children.
          </h1>

          <p className="hero-description">
            Welcome to {hospital.name}, providing specialised
            healthcare for mothers, newborns and children.
          </p>

          <Link
            to="/appointment"
            className="primary-button hero-button"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
            </svg>

            Book an Appointment
          </Link>
        </div>
      </div>
      </section>

      <CareSections />
      <HospitalHighlights />
      <HospitalContact />
    </>
  );
}