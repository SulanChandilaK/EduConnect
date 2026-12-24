const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');

// Private folder for tutor documents, outside the repository.
// A hosted server sets DOCUMENT_DIR to a folder that is kept between deployments.
const DEFAULT_DIR = path.join(
  os.homedir(),
  'EduConnect-private',
  'tutor-documents'
);

const DOCUMENT_DIR = path.resolve(process.env.DOCUMENT_DIR || DEFAULT_DIR);

// Windows doesn't expose POSIX permission bits (Node reports 0o666 for
// directories), so the owner-only mode check only applies on POSIX systems.
const SUPPORTS_POSIX_PERMISSIONS = process.platform !== 'win32';

// Creates the folder if it is missing, then checks that it is private.
async function prepareDocumentDir() {
  // 0o700 means only the owner can open the folder
  await fs.mkdir(DOCUMENT_DIR, { recursive: true, mode: 0o700 });

  const directory = await fs.lstat(DOCUMENT_DIR);

  if (
    !directory.isDirectory() ||
    directory.isSymbolicLink() ||
    (SUPPORTS_POSIX_PERMISSIONS && (directory.mode & 0o077) !== 0)
  ) {
    throw new Error(
      'Document directory must be a private directory with owner-only permissions.'
    );
  }
}

module.exports = { DOCUMENT_DIR, prepareDocumentDir };