import AppointmentForm from '../components/AppointmentForm';

export default function AppointmentPage() {
  return (
    <section className="appointment-section container">
      <div className="appointment-card">
        <h1>Book an Appointment</h1>

        <p>
          Enter your details and preferred appointment date
          and time to submit an appointment request.
        </p>

        <AppointmentForm />
      </div>
    </section>
  );
}
