
import { hospital } from '../config/hospital';
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p>
          © {new Date().getFullYear()} {hospital.name}.
          All rights reserved.
        </p>
      </div>
    </footer>
  );
}
