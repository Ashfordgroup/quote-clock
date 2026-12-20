// Quote Clock — local logic only. No network, storage, or upload.
// Arithmetic: projected PO date = start date + evaluation + approval + PO-release days.
// Buffer = quote expiry date - projected PO date, in whole days.
(function (root) {
  function parseDay(s) {
    if (typeof s !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    var d = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var dt = new Date(d);
    if (dt.getUTCFullYear() !== +m[1] || dt.getUTCMonth() !== +m[2] - 1 || dt.getUTCDate() !== +m[3]) return null;
    return d;
  }
  function fmt(ms) {
    var dt = new Date(ms);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return dt.getUTCFullYear() + '-' + p(dt.getUTCMonth() + 1) + '-' + p(dt.getUTCDate());
  }
  function nonNegInt(v) {
    var n = Number(v);
    if (!isFinite(n) || n < 0) return null;
    return Math.floor(n);
  }
  var DAY = 86400000;
  function evaluate(input) {
    input = input || {};
    var start = parseDay(input.startDate);
    var expiry = parseDay(input.expiryDate);
    var evaluation = nonNegInt(input.evaluationDays);
    var approval = nonNegInt(input.approvalDays);
    var release = nonNegInt(input.releaseDays);
    if (start === null || expiry === null || evaluation === null || approval === null || release === null) {
      return { verdict: 'INCOMPLETE', headline: 'Enter a start date, a quote expiry date, and whole days (0 or more) for evaluation, approval, and PO release.' };
    }
    var internalDays = evaluation + approval + release;
    var projected = start + internalDays * DAY;
    var bufferDays = Math.round((expiry - projected) / DAY);
    var daysLeft = Math.round((expiry - start) / DAY);
    var verdict, headline;
    if (daysLeft < 0) {
      verdict = 'EXPIRED';
      headline = 'The quote expiry date is already past on the start date you entered. Ask for a re-quote or a written extension before evaluating further.';
    } else if (bufferDays < 0) {
      verdict = 'NO BUFFER';
      headline = 'On these day counts the purchase order lands after the quote expires. Ask for a written extension now, shorten the internal path, or expect a re-quote.';
    } else if (bufferDays <= 2) {
      verdict = 'TIGHT';
      headline = 'The order lands inside the validity window, with almost no slack. One slipped approval day can expire the price. Ask for a written extension as insurance and move the approval today.';
    } else {
      verdict = 'IN WINDOW';
      headline = 'On these day counts the purchase order lands before the quote expires, with buffer to spare. Keep the expiry date on the follow-up list anyway — a re-quote after expiry usually restarts the price discussion.';
    }
    return {
      verdict: verdict, headline: headline,
      internalDays: internalDays, projectedDate: fmt(projected),
      bufferDays: bufferDays, daysLeft: daysLeft
    };
  }
  var api = { evaluate: evaluate, parseDay: parseDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.QuoteClock = api;
})(typeof window !== 'undefined' ? window : globalThis);
