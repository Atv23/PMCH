import { Link } from "react-router-dom";
import "./CareSections.css";

export default function CareSections() {
  return (
    <section className="care-sections">
      <div className="container care-grid">
        <article id="mother-care" className="care-card mother-care">
          <img
            className="care-image"
            src="/home/mother-care.webp"
            alt=""
          />

          <div className="care-card-content">
            <svg
              className="care-icon"
              viewBox="0 0 64 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 76c4-9 3-17 1-25-2-9 1-16 7-23" />
              <path d="M14 52C4 46 8 34 13 27c4-6 2-12 7-18C26 1 39 1 46 8c5 5 6 11 1 17l-4 3-1 7-6 2-5-4" />
              <path d="M44 9c-2 7-7 11-15 13-4 1-5 5-5 10" />
              <path d="M29 36c0 7 6 10 13 13 10 4 16 12 12 21-3 8-13 9-20 5" />
              <path d="M36 65c-10-7-2-15 4-8 6-7 14 1 4 8l-4 4z" />
            </svg>

            <div className="care-card-text">
              <h2>Mother Care</h2>

              <p>
                Complete care for women through pregnancy,
                delivery and beyond.
              </p>

              <Link to="/appointment" className="care-button">
                Explore Mother Care
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>
        </article>

        <article id="child-care" className="care-card child-care">
          <img
            className="care-image"
            src="/home/child-care.webp"
            alt=""
          />

          <div className="care-card-content">
            <svg
              className="care-icon"
              viewBox="0 0 64 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 35C10 21 19 11 32 11s22 10 22 24" />
              <path d="M10 35c-10-3-10 13 0 11 3 12 11 19 22 19s19-7 22-19c10 2 10-14 0-11" />
              <path d="M33 11c-8-7-3-12 3-10" />
              <circle cx="22" cy="37" r="2" fill="currentColor" />
              <circle cx="42" cy="37" r="2" fill="currentColor" />
              <path d="M23 48q9 10 18 0" />
            </svg>

            <div className="care-card-text">
              <h2>Child Care</h2>

              <p>
                Dedicated paediatric care for growing children,
                from infancy to adolescence.
              </p>

              <Link to="/appointment" className="care-button">
                Explore Child Care
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}