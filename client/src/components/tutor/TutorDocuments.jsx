import { useEffect, useRef, useState } from "react";
import ConfirmModal from "../ui/ConfirmModal";
import { Spinner } from "../ui/Skeleton";
import {
  cardClass,
  errorBox,
  labelClass,
  primaryBtn,
  successBox,
} from "../ui/styles";
import {
  deleteTutorDocument,
  downloadTutorDocument,
  getTutorDocuments,
  uploadTutorDocument,
} from "../../services/tutorDocumentService";
import { formatDate } from "../../utils/format";

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TutorDocuments({ disabled = false }) {
  const fileRef = useRef(null);
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [pendingDeleteDoc, setPendingDeleteDoc] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getTutorDocuments()
      .then(setDocuments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpload(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!file) {
      setError("Please select a PDF, JPG or PNG file first.");
      return;
    }

    setUploading(true);
    try {
      const created = await uploadTutorDocument(file);
      setDocuments((prev) => [created, ...prev]);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setNotice("Qualification document uploaded.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(doc) {
    setError("");
    setDownloadingId(doc.id);
    try {
      await downloadTutorDocument(doc);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDeleteDoc) return;
    setError("");
    setNotice("");
    setDeletingId(pendingDeleteDoc.id);
    try {
      await deleteTutorDocument(pendingDeleteDoc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== pendingDeleteDoc.id));
      setNotice("Document removed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
      setPendingDeleteDoc(null);
    }
  }

  return (
    <section className={cardClass}>
      <ConfirmModal
        open={Boolean(pendingDeleteDoc)}
        title="Remove qualification document?"
        message={
          pendingDeleteDoc
            ? `Are you sure you want to remove "${pendingDeleteDoc.originalFilename || pendingDeleteDoc.fileName}"? You can re-upload a replacement before submitting for verification.`
            : ""
        }
        confirmLabel="Remove document"
        variant="danger"
        busy={deletingId !== null}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteDoc(null)}
      />

      <h2 className="text-lg font-bold text-slate-900">
        Verification documents
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Upload your NIC/Passport and academic degree or teaching certificates
        (PDF, JPG, or PNG).
      </p>

      {error && <p role="alert" className={`${errorBox} mt-4`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mt-4`}>{notice}</p>}

      {!disabled && (
        <form
          onSubmit={handleUpload}
          className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-9">
            <label htmlFor="docFile" className={labelClass}>
              Choose qualification or ID file
            </label>
            <input
              ref={fileRef}
              id="docFile"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={uploading}
              className={`${primaryBtn} w-full`}
            >
              {uploading && <Spinner />}
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading documents...</p>
      ) : documents.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
          No documents uploaded yet. At least one supporting document is
          required before submitting for verification.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-slate-200">
          {documents.map((doc) => {
            const displayName = doc.originalFilename || doc.fileName || "Document";
            return (
              <li
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatFileSize(doc.fileSize || doc.size)}
                    {(doc.uploadedAt || doc.createdAt) &&
                      ` · Uploaded ${formatDate(doc.uploadedAt || doc.createdAt)}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={downloadingId === doc.id}
                    onClick={() => handleDownload(doc)}
                    className="text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                  >
                    {downloadingId === doc.id ? "Downloading..." : "Download"}
                  </button>

                  {!disabled && (
                    <button
                      type="button"
                      disabled={deletingId === doc.id}
                      onClick={() => setPendingDeleteDoc(doc)}
                      className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      {deletingId === doc.id ? "Removing..." : "Remove"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}