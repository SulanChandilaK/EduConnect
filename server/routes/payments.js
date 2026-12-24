const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');
const { notifyBookingEvent } = require('../utils/notifications');
const {
    PAYHERE_CHECKOUT_URL,
    CURRENCY,
    isPayHereReady,
    makeCheckoutHash,
    isValidNotification,
} = require('../utils/payhere');

const router = express.Router();

// Every session is one hour long, so the price is hourly rate x 1
const SESSION_HOURS = 1;

// Our order id is "EDU-" plus the payment id, for example "EDU-12"
const ORDER_PREFIX = 'EDU-';

// PayHere status codes: 2 success, 0 pending, -1 cancelled, -2 failed
const STATUS_SUCCESS = '2';
const STATUS_CANCELLED = '-1';
const STATUS_FAILED = '-2';

// POST /api/payments/checkout  (student only)
// Body: { bookingId }
// Returns the PayHere page address and the form fields the frontend must send there.
router.post('/checkout', authenticate, authorize('student'), async (req, res, next) => {
    let connection;

    try {
        const body = req.body || {};
        const bookingId = body.bookingId;

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'A valid bookingId is required.' });
        }

        if (!isPayHereReady()) {
            console.error('PayHere is not set up. Check the PAYHERE_ values in server/.env.');
            return res.status(503).json({
                status: 'error',
                message: 'Payments are not available right now.',
            });
        }

        // A transaction: all of these steps are saved together, or none are.
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // FOR UPDATE locks this booking, so a double click cannot create two payments.
        // Another student's booking gets the same 404, so ids are not revealed.
        const [bookings] = await connection.query(
            `SELECT b.id, b.subject, b.status, b.hourly_rate, u.full_name, u.email, u.mobile
       FROM bookings b
       JOIN users u ON u.id = b.student_id
       WHERE b.id = ? AND b.student_id = ?
       FOR UPDATE`,
            [bookingId, req.user.id]
        );

        if (bookings.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        const booking = bookings[0];

        if (booking.status !== 'completed') {
            await connection.rollback();
            return res.status(409).json({
                status: 'error',
                message: 'You can pay for a session only after it is completed.',
            });
        }

        // PayHere requires a phone number
        if (!booking.mobile) {
            await connection.rollback();
            return res.status(400).json({
                status: 'error',
                message: 'Please add your mobile number to your profile before paying.',
            });
        }

        const [payments] = await connection.query(
            "SELECT id, status FROM payments WHERE booking_id = ? AND status IN ('pending', 'succeeded')",
            [bookingId]
        );

        if (payments.some((payment) => payment.status === 'succeeded')) {
            await connection.rollback();
            return res.status(409).json({ status: 'error', message: 'This session is already paid.' });
        }

        const amount = (Number(booking.hourly_rate) * SESSION_HOURS).toFixed(2);

        // Use the waiting payment again if there is one, otherwise create it
        let paymentId;
        if (payments.length > 0) {
            paymentId = payments[0].id;
        } else {
            const [result] = await connection.query(
                'INSERT INTO payments (booking_id, amount) VALUES (?, ?)',
                [bookingId, amount]
            );
            paymentId = result.insertId;
        }

        await connection.commit();

        const orderId = `${ORDER_PREFIX}${paymentId}`;
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

        // PayHere wants first and last name separately
        const nameParts = booking.full_name.trim().split(/\s+/);
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || firstName;

        return res.status(200).json({
            status: 'success',
            data: {
                paymentId,
                checkoutUrl: PAYHERE_CHECKOUT_URL,
                fields: {
                    merchant_id: process.env.PAYHERE_MERCHANT_ID,
                    return_url: `${clientUrl}/student`,
                    cancel_url: `${clientUrl}/student`,
                    notify_url: process.env.PAYHERE_NOTIFY_URL,
                    order_id: orderId,
                    items: `${booking.subject} tutoring session`,
                    currency: CURRENCY,
                    amount,
                    first_name: firstName,
                    last_name: lastName,
                    email: booking.email,
                    phone: booking.mobile,
                    // PayHere requires an address, but EduConnect does not store one
                    address: 'Not provided',
                    city: 'Not provided',
                    country: 'Sri Lanka',
                    hash: makeCheckoutHash(orderId, amount),
                },
            },
        });
    } catch (error) {
        if (connection) await connection.rollback();
        next(error);
    } finally {
        // Always give the connection back to the pool
        if (connection) connection.release();
    }
});

// POST /api/payments/notify  (called by PayHere, not by our frontend)
// There is no login here, so the md5sig signature proves the message is from PayHere.
router.post('/notify', async (req, res, next) => {
    let connection;

    try {
        const body = req.body || {};

        if (!isPayHereReady() || !isValidNotification(body)) {
            return res.status(400).json({ status: 'error', message: 'Invalid payment notification.' });
        }

        const paymentId = Number(String(body.order_id).replace(ORDER_PREFIX, ''));

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Lock the booking first (same order as checkout), then read the payment
        const [found] = await connection.query(
            `SELECT b.id AS booking_id
       FROM bookings b
       JOIN payments p ON p.booking_id = b.id
       WHERE p.id = ?
       FOR UPDATE`,
            [paymentId]
        );

        if (found.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'Payment not found.' });
        }

        const bookingId = found[0].booking_id;
        const [payments] = await connection.query(
            'SELECT id, amount, status FROM payments WHERE booking_id = ?',
            [bookingId]
        );
        const payment = payments.find((row) => row.id === paymentId);

        // The booking is already paid. PayHere can send the same message twice,
        // so answer OK and change nothing.
        const paidPayment = payments.find((row) => row.status === 'succeeded');
        if (paidPayment) {
            await connection.rollback();
            if (paidPayment.id !== paymentId && body.status_code === STATUS_SUCCESS) {
                console.error(`Booking ${bookingId} was paid twice. Check PayHere payment ${body.payment_id}.`);
            }
            return res.status(200).json({ status: 'success', message: 'Already processed.' });
        }

        if (body.status_code === STATUS_SUCCESS) {
            // The student must have paid exactly what we asked for
            if (Number(body.payhere_amount) !== Number(payment.amount) || body.payhere_currency !== CURRENCY) {
                await connection.rollback();
                console.error(`Payment ${paymentId}: PayHere amount or currency does not match.`);
                return res.status(400).json({ status: 'error', message: 'Amount does not match.' });
            }

            const [settings] = await connection.query(
                'SELECT commission_rate FROM commission_settings WHERE id = 1'
            );
            if (settings.length === 0) {
                throw new Error('Commission rate is missing from commission_settings.');
            }

            // Example: 2000.00 at 10% -> commission 200.00, tutor earning 1800.00
            const amount = Number(payment.amount);
            const commission = Math.round(amount * Number(settings[0].commission_rate)) / 100;
            const tutorEarning = amount - commission;

            await connection.query(
                `UPDATE payments
         SET status = 'succeeded', commission_amount = ?, tutor_earning = ?, stripe_reference = ?
         WHERE id = ?`,
                // The stripe_reference column holds the PayHere payment id
                [commission.toFixed(2), tutorEarning.toFixed(2), body.payment_id, paymentId]
            );
            await connection.commit();

            // Tell the student and the tutor
            await notifyBookingEvent(bookingId, 'paid');
        } else if (body.status_code === STATUS_CANCELLED || body.status_code === STATUS_FAILED) {
            await connection.query("UPDATE payments SET status = 'failed' WHERE id = ?", [paymentId]);
            await connection.commit();
        } else {
            // Still pending: nothing to change yet
            await connection.rollback();
        }

        return res.status(200).json({ status: 'success', message: 'Notification received.' });
    } catch (error) {
        if (connection) await connection.rollback();
        next(error);
    } finally {
        if (connection) connection.release();
    }
});

module.exports = router;