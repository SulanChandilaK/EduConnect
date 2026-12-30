const express = require('express');
const cors = require('cors');
require('dotenv').config();
 
// Refuse to start without a JWT secret. Never fall back to a guessable default.
const WEAK_JWT_SECRETS = ['secret', 'secret_key', 'changeme', 'your_jwt_secret'];
const jwtSecret = process.env.JWT_SECRET;
 
if (!jwtSecret) {
  console.error('JWT_SECRET is not set. Add a long random value to server/.env (see .env.example).');
  process.exit(1);
}
 
if (WEAK_JWT_SECRETS.includes(jwtSecret) || jwtSecret.length < 32) {
  if (process.env.NODE_ENV === 'production') {
    console.error('JWT_SECRET is too weak for production. Use at least 32 random characters.');
    process.exit(1);
  }
  console.warn('WARNING: JWT_SECRET is weak. Generate a strong one (see .env.example) before sharing or deploying.');
}
 
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const tutorSearchRoutes = require('./routes/tutorSearch');
const tutorRatingRoutes = require('./routes/tutorRatings');
const tutorAvailabilityRoutes = require('./routes/tutorAvailability');
const tutorRoutes = require('./routes/tutors');
const tutorDocumentRoutes = require('./routes/tutorDocuments');
const bookingRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const adminUserRoutes = require('./routes/adminUsers');
const adminSettingsRoutes = require('./routes/adminSettings');
const adminDisputeRoutes = require('./routes/adminDisputes');
const adminReportRoutes = require('./routes/adminReports');
const disputeRoutes = require('./routes/disputes');
const catalogueRoutes = require('./routes/catalogue');
const notificationRoutes = require('./routes/notifications');
const reviewRoutes = require('./routes/reviews');
const paymentRoutes = require('./routes/payments');
const { startReminderTimer } = require('./utils/notifications');
 
const app = express();
const PORT = process.env.PORT || 5000;
 
// Middlewares
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
 
// Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'EduConnect Backend API is running',
    timestamp: new Date().toISOString(),
  });
});
 
// Authentication Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tutors', tutorSearchRoutes);
app.use('/api/tutors', tutorRatingRoutes);
app.use('/api/tutors', tutorAvailabilityRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/tutor-documents', tutorDocumentRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/disputes', adminDisputeRoutes);
app.use('/api/admin/reports', adminReportRoutes);
app.use('/api/admin', adminSettingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/catalogue', catalogueRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
 
// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
  });
});
 
// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});
 
app.listen(PORT, () => {
  console.log(`EduConnect server running on port ${PORT}`);
 
  // Checks every 10 minutes for sessions that need a 24-hour reminder
  startReminderTimer();
});