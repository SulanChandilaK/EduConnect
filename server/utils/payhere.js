const crypto = require('crypto');

// PayHere sandbox (test mode). No real money moves here.
const PAYHERE_CHECKOUT_URL = 'https://sandbox.payhere.lk/pay/checkout';
const CURRENCY = 'LKR';

// MD5 turns any text into a fixed 32-character code. PayHere wants it in capitals.
function md5Upper(text) {
    return crypto.createHash('md5').update(text).digest('hex').toUpperCase();
}

// true when server/.env has everything PayHere needs
function isPayHereReady() {
    return Boolean(
        process.env.PAYHERE_MERCHANT_ID &&
        process.env.PAYHERE_MERCHANT_SECRET &&
        process.env.PAYHERE_NOTIFY_URL
    );
}

// The signature we send with a payment request, so nobody can change the amount.
// amount must be text with two decimals, for example "2000.00".
function makeCheckoutHash(orderId, amount) {
    return md5Upper(
        process.env.PAYHERE_MERCHANT_ID +
        orderId +
        amount +
        CURRENCY +
        md5Upper(process.env.PAYHERE_MERCHANT_SECRET)
    );
}

// true only if this message was really signed with our merchant secret
function isValidNotification(body) {
    if (body.merchant_id !== process.env.PAYHERE_MERCHANT_ID) return false;

    const expected = md5Upper(
        `${body.merchant_id}${body.order_id}${body.payhere_amount}${body.payhere_currency}${body.status_code}` +
        md5Upper(process.env.PAYHERE_MERCHANT_SECRET)
    );
    return body.md5sig === expected;
}

module.exports = {
    PAYHERE_CHECKOUT_URL,
    CURRENCY,
    isPayHereReady,
    makeCheckoutHash,
    isValidNotification,
};