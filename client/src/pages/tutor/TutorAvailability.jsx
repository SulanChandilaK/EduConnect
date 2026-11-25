import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import {
  cardClass,
  primaryBtn,
} from "../../components/ui/styles";

export default function TutorAvailability() {
  return (
    <DashboardLayout
      title="Weekly availability"
      subtitle="Persistent availability is not implemented yet."
    >
      <section className={`${cardClass} space-y-4`}>
        <p className="text-slate-600">
          The previous availability editor used demo storage.
          Availability editing is temporarily disabled until
          a real backend endpoint is available.
        </p>

        <Link
          to="/tutor/profile"
          className={`${primaryBtn} inline-flex`}
        >
          Edit tutor profile
        </Link>
      </section>
    </DashboardLayout>
  );
}