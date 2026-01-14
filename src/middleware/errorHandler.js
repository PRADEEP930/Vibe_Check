function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Default error
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // SQLite constraint errors
  if (err.code === 'SQLITE_CONSTRAINT') {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        error: 'Duplicate entry',
        message: 'This record already exists'
      });
    }
  }

  res.status(statusCode).json({
    error: 'Server Error',
    message: process.env.NODE_ENV === 'development' ? message : 'Something went wrong'
  });
}

module.exports = errorHandler;