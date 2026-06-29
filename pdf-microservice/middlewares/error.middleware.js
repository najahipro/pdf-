export const errorHandler = (err, req, res, next) => {
  console.error(err.stack || err.message);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File size exceeds the allowed limit.' });
  }

  if (err.message === 'INVALID_FILE_TYPE_PDF') {
    return res.status(415).json({ error: 'Only PDF files are allowed.' });
  }

  if (err.message === 'INVALID_FILE_TYPE_IMAGE') {
    return res.status(415).json({ error: 'Only JPG and PNG images are allowed.' });
  }

  // Catch generic errors (e.g. memory issues, pdf-lib parsing errors)
  res.status(500).json({ error: 'An unexpected error occurred during processing.' });
};
