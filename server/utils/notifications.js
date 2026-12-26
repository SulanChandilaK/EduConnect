const pool = require('../config/db');

// Reminders go out this many hours before an accepted session
const REMINDER_HOURS_BEFORE = 24;

// How often the server looks for sessions that need a reminder
const REMINDER_CHECK_MINUTES = 240;

// Every reminder message starts with this, so we can tell if one was already sent
const REMINDER_PREFIX = 'Reminder:';

// A date as Sri Lanka "YYYY-MM-DD HH:MM" (same format as nowInSriLanka in bookings.js)
function sriLankaTime(date) {
    return date
        .toLocaleString('sv-SE', { timeZone: 'Asia/Colombo' })
        .slice(0, 16);
}

// Saves one in-app notification.
// A failed notification must not break the booking action, so errors are only logged.
async function notifyUser(userId, bookingId, message) {
    try {
        await pool.query(
            'INSERT INTO notifications (recipient_user_id, booking_id, message) VALUES (?, ?, ?)',
            [userId, bookingId, message]
        );
    } catch (error) {
        console.error('Could not save notification:', error.message);
    }
}

// The details we need to write a message about a booking, plus both user ids
async function getBookingDetails(bookingId) {
    const [rows] = await pool.query(
        `SELECT b.id, b.subject,
            DATE_FORMAT(b.session_date, '%Y-%m-%d') AS session_date,
            TIME_FORMAT(b.start_time, '%H:%i') AS start_time,
            DATE_FORMAT(b.requested_new_date, '%Y-%m-%d') AS new_date,
            TIME_FORMAT(b.requested_new_start_time, '%H:%i') AS new_time,
            b.student_id,
            student.full_name AS student_name,
            tp.user_id AS tutor_user_id,
            tutor_user.full_name AS tutor_name
     FROM bookings b
     JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
     JOIN users tutor_user ON tutor_user.id = tp.user_id
     JOIN users student ON student.id = b.student_id
     WHERE b.id = ?`,
        [bookingId]
    );
    return rows.length > 0 ? rows[0] : null;
}

// Creates the right notification for a booking event.
// event: 'requested', 'accepted', 'declined', 'cancelled', 'completed', 'paid',
//        'reschedule_requested', 'reschedule_accepted' or 'reschedule_rejected'
// actorUserId: the user who did the action (needed for 'cancelled')
async function notifyBookingEvent(bookingId, event, actorUserId) {
    try {
        const b = await getBookingDetails(bookingId);
        if (!b) return;

        const session = `${b.subject} session on ${b.session_date} at ${b.start_time}`;

        if (event === 'requested') {
            await notifyUser(b.tutor_user_id, b.id, `New booking request from ${b.student_name}: ${session}.`);
        } else if (event === 'accepted') {
            await notifyUser(b.student_id, b.id, `${b.tutor_name} accepted your ${session}.`);
        } else if (event === 'declined') {
            await notifyUser(b.student_id, b.id, `${b.tutor_name} declined your ${session}.`);
        } else if (event === 'cancelled') {
            // Tell the other person, not the one who cancelled
            if (actorUserId === b.student_id) {
                await notifyUser(b.tutor_user_id, b.id, `${b.student_name} cancelled the ${session}.`);
            } else {
                await notifyUser(b.student_id, b.id, `${b.tutor_name} cancelled the ${session}.`);
            }
        } else if (event === 'completed') {
            await notifyUser(
                b.student_id,
                b.id,
                `Your ${session} with ${b.tutor_name} is completed. You can leave a review after you pay for it.`
            );
        } else if (event === 'paid') {
            await notifyUser(b.student_id, b.id, `Your payment for the ${session} was successful. You can now leave a review.`);
            await notifyUser(b.tutor_user_id, b.id, `${b.student_name} paid for the ${session}.`);
        } else if (event === 'reschedule_requested') {
            await notifyUser(
                b.tutor_user_id,
                b.id,
                `${b.student_name} asked to move the ${session} to ${b.new_date} at ${b.new_time}.`
            );
        } else if (event === 'reschedule_accepted') {
            // The booking already has the new time here
            await notifyUser(b.student_id, b.id, `${b.tutor_name} accepted the new time. Your ${session} is confirmed.`);
        } else if (event === 'reschedule_rejected') {
            await notifyUser(b.student_id, b.id, `${b.tutor_name} rejected the new time. Your ${session} stays as it was.`);
        }
    } catch (error) {
        console.error('Could not create booking notification:', error.message);
    }
}

// Tells the student and the tutor what the admin decided about a dispute
async function notifyDisputeResolved(bookingId, resolution) {
    try {
        const b = await getBookingDetails(bookingId);
        if (!b) return;

        const message = `The dispute about the ${b.subject} session on ${b.session_date} at ${b.start_time} was resolved. Decision: ${resolution}`;

        await notifyUser(b.student_id, b.id, message);
        await notifyUser(b.tutor_user_id, b.id, message);
    } catch (error) {
        console.error('Could not create dispute notification:', error.message);
    }
}

// Sends a reminder to the student and the tutor of every accepted session
// that starts in the next 24 hours, unless they already got one.
async function sendDueReminders() {
    try {
        const now = new Date();
        const later = new Date(now.getTime() + REMINDER_HOURS_BEFORE * 60 * 60 * 1000);

        const [bookings] = await pool.query(
            `SELECT b.id FROM bookings b
       WHERE b.status = 'accepted'
         AND TIMESTAMP(b.session_date, b.start_time) > ?
         AND TIMESTAMP(b.session_date, b.start_time) <= ?`,
            [sriLankaTime(now), sriLankaTime(later)]
        );

        for (const row of bookings) {
            const b = await getBookingDetails(row.id);
            if (!b) continue;

            const session = `${b.subject} session on ${b.session_date} at ${b.start_time}`;
            const people = [
                { userId: b.student_id, message: `${REMINDER_PREFIX} your ${session} with ${b.tutor_name} starts within 24 hours.` },
                { userId: b.tutor_user_id, message: `${REMINDER_PREFIX} your ${session} with ${b.student_name} starts within 24 hours.` },
            ];

            for (const person of people) {
                // Skip if this person already has a reminder for this date and time.
                // A rescheduled session has a new time, so it gets a new reminder.
                const [sent] = await pool.query(
                    `SELECT id FROM notifications
           WHERE booking_id = ? AND recipient_user_id = ? AND message LIKE ?
           LIMIT 1`,
                    [b.id, person.userId, `${REMINDER_PREFIX}% on ${b.session_date} at ${b.start_time} %`]
                );

                if (sent.length === 0) {
                    await notifyUser(person.userId, b.id, person.message);
                }
            }
        }
    } catch (error) {
        console.error('Reminder check failed:', error.message);
    }
}

// Called once from index.js when the server starts
function startReminderTimer() {
    sendDueReminders();
    setInterval(sendDueReminders, REMINDER_CHECK_MINUTES * 60 * 1000);
}

module.exports = {
    notifyBookingEvent,
    notifyDisputeResolved,
    sriLankaTime,
    sendDueReminders,
    startReminderTimer,
};