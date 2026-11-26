import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  cardClass,
  errorBox,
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

export default function AdminApplicationDetail() {
  const { id } = useParams();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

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

  async function handleApprove() {
    if (
      !window.confirm(
        "Approve this tutor? They will be marked as verified."
      )
    ) {
      return;
    }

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
    }
  }

  async function handleReject(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const trimmed = reason.trim();

    if (!trimmed || trimmed.length > 1000) {
      setError("Enter a rejection reason of 1 to 1000 characters.");
      return;
    }

    if (!window.confirm("Reject this application and send the reason to the tutor?")) {
      return;
    }

    setBusy(true);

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
        <p className="text-slate-500">Loading application...</p>
      </DashboardLayout>
    );
  }

  if (!application) {
    return (
      <DashboardLayout title="Review application">
        <p role="alert" className={`${errorBox} mb-4`}>
          {error || "Application not found."}
        </p>
        <Link to="/admin" className={secondaryBtn}>
          Back to applications
        </Link>
      </DashboardLayout>
    );
  }

  const tutor = application.tutor;

  return (
    <DashboardLayout
      title="Review application"
      subtitle={`${tutor.fullName} · submitted ${new Date(
        application.submittedAt
      ).toLocaleString()}`}
      actions={<StatusBadge status={application.status} />}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <Link to="/admin" className="text-sm font-semibold text-blue-700 hover:underline">
          ← Back to applications
        </Link>

        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className={successBox}>
            {notice}
          </p>
        )}

        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold">Tutor</h2>
          <p className="text-sm">
            {tutor.fullName} · {tutor.email} · {tutor.mobile || "No mobile"}
          </p>
          <p className="font-semibold">{tutor.headline}</p>
          <p className="whitespace-pre-wrap text-sm text-slate-700">
            {tutor.bio || "No description."}
          </p>
          <p className="text-sm">Hourly rate: {formatLKR(tutor.hourlyRate)}</p>
        </section>

        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold">Subjects and levels</h2>
          <ul className="space-y-1 text-sm">
            {tutor.offerings.map((item) => (
              <li key={`${item.subject}-${item.academicLevel}`}>
                {item.subject} — {item.academicLevel}
              </li>
            ))}
          </ul>
        </section>

        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold">Declared qualifications</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {tutor.qualifications.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        </section>

        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold">Evidence documents</h2>
          {application.documents.length === 0 ? (
            <p className="text-sm text-slate-500">No documents.</p>
          ) : (
            <ul className="space-y-3">
              {application.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium">
                      {doc.originalFilename}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(doc.sizeBytes / 1024).toFixed(1)} KiB
                    </p>
                  </div>
                  <button
                    type="button"
                    className={secondaryBtn}
                    disabled={busy}
                    onClick={() => handleDownload(doc)}
                  >
                    Download
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {application.status === "pending" ? (
          <section className={`${cardClass} space-y-5`}>
            <h2 className="text-lg font-bold">Decision</h2>

            <button
              type="button"
              className={primaryBtn}
              disabled={busy}
              onClick={handleApprove}
            >
              Approve tutor
            </button>

            <form onSubmit={handleReject} className="space-y-3">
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
                placeholder="Explain what must be corrected"
              />
              <button type="submit" className={secondaryBtn} disabled={busy}>
                Reject application
              </button>
            </form>
          </section>
        ) : (
          <section className={`${cardClass} space-y-2`}>
            <h2 className="text-lg font-bold">Decision recorded</h2>
            <p className="text-sm">
              {application.status === "approved" ? "Approved" : "Rejected"}
              {application.reviewedAt &&
                ` on ${new Date(application.reviewedAt).toLocaleString()}`}
            </p>
            {application.decisionReason && (
              <p className="whitespace-pre-wrap text-sm text-slate-700">
                Reason: {application.decisionReason}
              </p>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}