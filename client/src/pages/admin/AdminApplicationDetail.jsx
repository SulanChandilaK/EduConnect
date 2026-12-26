import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  dangerBtn,
  errorBox,
  focusRing,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import {
  approveApplication,
  downloadApplicationDocument,
  getApplication,
  rejectApplication,
} from "../../services/adminService";
import { formatLKR } from "../../utils/format";

const ICONS = {
  arrowLeft: <path d="m15 18-6-6 6-6" />,
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  x: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

export default function AdminApplicationDetail() {
  const { id } = useParams();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmAction, setConfirmAction] = useState(null); // 'approve' | 'reject' | null

  useEffect(() => {
    let ignore = false;

    setLoading(true);

    getApplication(id)
      .then((item) => {
        if (!ignore) setApplication(item);
      })
      .catch((err) => {
        if (!ignore) {
          setApplication(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  async function handleConfirmApprove() {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await approveApplication(id);
      setNotice("Application approved. The tutor is now verified.");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
      setReloadKey((key) => key + 1);
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  }

  function handleRejectSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const trimmed = reason.trim();

    if (!trimmed || trimmed.length > 1000) {
      setError("Enter a rejection reason of 1 to 1000 characters.");
      return;
    }

    setConfirmAction("reject");
  }

  async function handleConfirmReject() {
    const trimmed = reason.trim();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await rejectApplication(id, trimmed);
      setNotice("Application rejected. The tutor can correct and resubmit.");
      setReason("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
      setReloadKey((key) => key + 1);
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  }

  async function handleDownload(doc) {
    setBusy(true);
    setError("");

    try {
      await downloadApplicationDocument(id, doc);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !application) {
    return (
      <DashboardLayout title="Review application">
        <div className="py-12">
          <WifiLoader text="Loading application" />
        </div>
      </DashboardLayout>
    );
  }

  if (!application) {
    return (
      <DashboardLayout title="Review application">
        <div role="alert" className={`${errorBox} mb-4`}>
          {error || "Application not found."}
        </div>
        <Link to="/admin" className={secondaryBtn}>
          <Icon name="arrowLeft" className="h-4 w-4" />
          Back to applications
        </Link>
      </DashboardLayout>
    );
  }

  const tutor = application.tutor;
  const initials =
    tutor.fullName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "T";

  return (
    <DashboardLayout
      title="Review application"
      subtitle={`${tutor.fullName} · submitted ${new Date(
        application.submittedAt
      ).toLocaleString()}`}
      actions={<StatusBadge status={application.status} />}
    >
      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction === "approve"
            ? "Approve this tutor?"
            : "Reject this application?"
        }
        message={
          confirmAction === "approve"
            ? `${tutor.fullName} will be marked as verified and their listing can go live.`
            : "The rejection reason will be sent to the tutor so they can correct and resubmit."
        }
        confirmLabel={
          confirmAction === "approve" ? "Approve tutor" : "Reject application"
        }
        variant={confirmAction === "approve" ? "primary" : "danger"}
        busy={busy}
        onConfirm={
          confirmAction === "approve"
            ? handleConfirmApprove
            : handleConfirmReject
        }
        onCancel={() => setConfirmAction(null)}
      />

      <Link
        to="/admin"
        className={`mb-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700 motion-reduce:transition-none ${focusRing}`}
      >
        <Icon name="arrowLeft" className="h-3.5 w-3.5" />
        Back to applications
      </Link>

      {error && (
        <div
          role="alert"
          className={`${errorBox} mb-5 flex items-start justify-between gap-3`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className={`rounded-md p-0.5 text-red-700 transition hover:bg-red-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`${successBox} mb-5 flex items-start justify-between gap-3`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Icon
              name="checkCircle"
              className="h-4 w-4 shrink-0 text-emerald-600"
            />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className={`rounded-md p-0.5 text-emerald-800 transition hover:bg-emerald-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Application Details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Royal-Blue Gradient Tutor Header Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="relative isolate overflow-hidden bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 px-6 py-7 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
                style={{
                  backgroundImage:
                    "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
              />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-2xl font-extrabold text-white ring-2 ring-white/30 backdrop-blur-xs">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="break-words text-xl font-extrabold tracking-tight sm:text-2xl">
                      {tutor.fullName}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-blue-100/95 sm:text-sm">
                      <span className="inline-flex items-center gap-1.5 break-all">
                        <Icon name="mail" className="h-3.5 w-3.5 shrink-0" />
                        {tutor.email}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="phone" className="h-3.5 w-3.5 shrink-0" />
                        {tutor.mobile || "No mobile"}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="rounded-xl bg-white/15 px-3.5 py-1.5 text-sm font-extrabold text-white ring-1 ring-white/25 backdrop-blur-xs">
                  {formatLKR(tutor.hourlyRate)} / hr
                </span>
              </div>
            </div>

            <div className="space-y-2 p-6">
              <p className="text-sm font-bold text-slate-900">
                {tutor.headline || "No headline provided"}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {tutor.bio || "No description provided."}
              </p>
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="book" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Subjects and levels
              </h2>
            </div>

            {tutor.offerings.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No subjects listed.</p>
            ) : (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {tutor.offerings.map((item) => (
                  <span
                    key={`${item.subject}-${item.academicLevel}`}
                    className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-800 ring-1 ring-blue-200/70"
                  >
                    {item.subject} · {item.academicLevel}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="award" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Declared qualifications
              </h2>
            </div>

            {tutor.qualifications.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No qualifications declared.
              </p>
            ) : (
              <ul className="mt-3.5 space-y-2 text-sm text-slate-700">
                {tutor.qualifications.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 px-3.5 py-2.5 ring-1 ring-slate-200/60"
                  >
                    <Icon
                      name="checkCircle"
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="file" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Evidence documents
              </h2>
            </div>

            {application.documents.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No documents attached.
              </p>
            ) : (
              <ul className="mt-3.5 space-y-2.5">
                {application.documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition hover:border-blue-200 motion-reduce:transition-none"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-blue-600 ring-1 ring-slate-200/70">
                        <Icon name="file" className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold text-slate-900">
                          {doc.originalFilename}
                        </p>
                        <p className="text-xs text-slate-500">
                          {(doc.sizeBytes / 1024).toFixed(1)} KiB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={secondaryBtn}
                      disabled={busy}
                      onClick={() => handleDownload(doc)}
                    >
                      <Icon name="download" className="h-4 w-4" />
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sticky Decision Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {application.status === "pending" ? (
            <section className={`${cardClass} space-y-5 border-blue-200/70`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-white shadow-xs">
                  <Icon name="shield" className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Admin decision
                </h2>
              </div>

              <button
                type="button"
                className={`${primaryBtn} w-full`}
                disabled={busy}
                onClick={() => setConfirmAction("approve")}
              >
                {busy && confirmAction === "approve" ? (
                  <Spinner />
                ) : (
                  <Icon name="checkCircle" className="h-4 w-4" />
                )}
                Approve tutor
              </button>

              <form
                onSubmit={handleRejectSubmit}
                className="space-y-3 border-t border-slate-100 pt-4"
              >
                <label htmlFor="reason" className={labelClass}>
                  Rejection reason (shown to the tutor)
                </label>
                <textarea
                  id="reason"
                  rows={4}
                  maxLength={1000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className={textareaClass}
                  placeholder="Explain what must be corrected..."
                />
                <button
                  type="submit"
                  className={`${dangerBtn} w-full`}
                  disabled={busy}
                >
                  Reject application
                </button>
              </form>
            </section>
          ) : (
            <section className={`${cardClass} space-y-3`}>
              <div className="flex items-center gap-2">
                <span
                  className={`grid h-8 w-8 place-items-center rounded-xl ${
                    application.status === "approved"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  <Icon
                    name={
                      application.status === "approved" ? "checkCircle" : "x"
                    }
                    className="h-4 w-4"
                  />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Decision recorded
                </h2>
              </div>

              <p className="text-sm font-medium text-slate-700">
                {application.status === "approved" ? "Approved" : "Rejected"}
                {application.reviewedAt &&
                  ` on ${new Date(application.reviewedAt).toLocaleString()}`}
              </p>

              {application.decisionReason && (
                <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700 ring-1 ring-slate-200/70">
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Reason
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">
                    {application.decisionReason}
                  </p>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </DashboardLayout>
  );
}