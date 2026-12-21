// All source trackers use Cambodia local time. Normalize the hour before ordering.
function hrRequestTimestampKey_(input) {
  const match = /^(20\d{2}-\d{2}-\d{2})[ T](\d{1,2}):([0-5]\d):([0-5]\d)(?:\s*(AM|PM))?$/i.exec(String(input || '').trim());
  if (!match || !hrValidDay_(match[1])) return '';
  let hour = Number(match[2]);
  if (match[5]) {
    if (hour < 1 || hour > 12) return '';
    hour = hour % 12 + (match[5].toUpperCase() === 'PM' ? 12 : 0);
  } else if (hour > 23) return '';
  return match[1] + ' ' + String(hour).padStart(2,'0') + ':' + match[3] + ':' + match[4];
}

function hrIsNewerRequest_(next, previous) {
  if (!previous) return true;
  const a = hrRequestTimestampKey_(next.timestamp);
  const b = hrRequestTimestampKey_(previous.timestamp);
  if (!a && b) return false;
  if (a !== b) return a > b;
  if (next.tracker !== previous.tracker) return false;
  return next.rowNumber >= previous.rowNumber;
}

function hrRequestPeriodLabel_(row) {
  const period = String(row[6] || '').trim();
  const code = String(row[10] || '').trim();
  const extension = String(row[12] || '').trim();
  // Explicit conversion from a half day is a full day, even when the log
  // calls the newly requested half an "Afternoon Extension".
  if (/\bfull\s*day\b/i.test(period) ||
      (/\bextension\b/i.test(period) &&
       (/\bconverted\s+H-(?:AL|SL|SP|UP)\s*->\s*(?:AL|SL|SP|UP)\b/i.test(extension) ||
        /^(?:AL|SL|SP|UP)\/(?:AL|SL|SP|UP)$/.test(code)))) return 'Full Day';
  if (/\bextension\b/i.test(period)) return 'Half Day'; // No confirmed session for an ambiguous extension.
  if (/\bmorning\b/i.test(period) && !/\bafternoon\b/i.test(period)) return 'Morning';
  if (/\bafternoon\b/i.test(period) && !/\bmorning\b/i.test(period)) return 'Afternoon';
  if (/\bhalf\s*day\b/i.test(period)) return 'Half Day';
  if (/^\d+\s+days?\b/i.test(period) || /\(Days:\s*\d/i.test(code) ||
      /^(?:AL|SL|SP|UP)(?:\/(?:AL|SL|SP|UP))?$/.test(code)) return 'Full Day';
  return '';
}
