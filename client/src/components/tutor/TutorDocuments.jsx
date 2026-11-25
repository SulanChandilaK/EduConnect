import { useEffect, useState } from "react";
import {
  cardClass,
  errorBox,
  secondaryBtn,
  successBox,
} from "../ui/styles";
import {
  deleteTutorDocument,
  downloadTutorDocument,
  getTutorDocuments,
  uploadTutorDocument,
} from "../../services/tutorDocumentService";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSION = /\.(pdf|png|jpe?g)$/i;

export default function TutorDocuments({
  status,
  profileBusy,
  onDocumentsChanged,
}) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [ready, setReady] = useState(false);

  const editable = ["draft", "rejected"].includes(status);
  const mutationsDisabled =
    !editable || profileBusy || busy || loading || !ready;

  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setReady(false);
    setError("");

    getTutorDocuments()
      .then((items) => {
        if (ignore) return;
        setDocuments(items);
        setReady(true);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  async function refreshAfterMutation() {
    try {
      const items = await getTutorDocuments();
      setDocuments(items);
      setReady(true);
    } catch {
      setReady(false);
      setError(
        "The change succeeded, but the document list could not be refreshed. Reload the list before making another change."
      );
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || mutationsDisabled) return;

    setError("");
    setNotice("");

    if (!ALLOWED_EXTENSION.test(file.name)) {
      setError("Choose a PDF, PNG, or JPEG file.");
      return;
    }

    if (file.size === 0 || file.size > MAX_SIZE) {
      setError("Choose a non-empty file no larger than 5 MiB.");
      return;
    }

    if (documents.length >= 5) {
      setError("Remove a document before uploading another. The limit is 5.");
      return;
    }

    setBusy(true);

    try {
      await uploadTutorDocument(file);
      onDocumentsChanged();
      setNotice(
        "Document uploaded. Your application is still a draft."
      );
      await refreshAfterMutation();
    } catch (err) {
      setError(
        `${err.message} If the connection failed, reload the list before retrying to check whether the upload completed.`
      );
      setReady(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(document) {
    if (mutationsDisabled) return;

    if (
      !window.confirm(
        `Permanently remove "${document.originalFilename}" from your application?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await deleteTutorDocument(document.id);
      onDocumentsChanged();

      setNotice(
        result.cleanupPending
          ? "Document removed from the application. Server file cleanup is pending; report this to the project maintainer."
          : "Qualification document deleted."
      );

      await refreshAfterMutation();
    } catch (err) {
      setError(err.message);
      setReady(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(document) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await downloadTutorDocument(document);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${cardClass} space-y-5`}>
      <div>
        <h2 className="text-lg font-bold">
          Qualification documents
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Upload PDF, PNG, or JPEG evidence. Maximum 5 documents,
          5 MiB each. Uploading does not submit your application.
        </p>
      </div>

      {!editable && (
        <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
          Documents are read-only while your profile is pending
          review or verified. Downloads remain available.
        </p>
      )}

      {profileBusy && editable && (
        <p className="text-sm text-slate-600">
          Save or finish your profile edits before changing documents.
        </p>
      )}

      <div>
        <label
          htmlFor="qualification-document"
          className="mb-2 block text-sm font-semibold"
        >
          Upload a qualification document
        </label>
        <input
          id="qualification-document"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={handleUpload}
          disabled={mutationsDisabled || documents.length >= 5}
          className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 disabled:opacity-50"
        />
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          Loading documents...
        </p>
      ) : ready && documents.length === 0 ? (
        <p className="text-sm text-slate-500">
          No qualification documents uploaded yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {documents.map((document) => (
            <li
              key={document.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
            >
              <div className="min-w-0">
                <p className="break-all text-sm font-medium">
                  {document.originalFilename}
                </p>
                <p className="text-xs text-slate-500">
                  {(document.sizeBytes / 1024).toFixed(1)} KiB
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  className={secondaryBtn}
                  disabled={busy || loading || !ready}
                  onClick={() => handleDownload(document)}
                >
                  Download
                </button>
                <button
                  type="button"
                  className="text-sm font-semibold text-red-700 disabled:opacity-50"
                  disabled={mutationsDisabled}
                  onClick={() => handleDelete(document)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className={secondaryBtn}
        disabled={busy || loading}
        onClick={() => setReloadKey((current) => current + 1)}
      >
        Reload document list
      </button>

      {busy && (
        <p role="status" className="text-sm text-slate-500">
          Processing document request...
        </p>
      )}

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
    </section>
  );
}