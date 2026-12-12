export const isValidIndianPhone = (input) => {
  if (!input) return false;
  const num = String(input).trim();

  // Exact 10-digit Indian mobile number starting with 6, 7, 8, or 9
  if (!/^[6-9]\d{9}$/.test(num)) return false;

  // Reject all identical digits (e.g. 8888888888, 9999999999)
  if (/^(\d)\1{9}$/.test(num)) return false;

  // Reject repeating 2-digit patterns (e.g. 9898989898)
  if (/^(\d{2})\1{4}$/.test(num)) return false;

  // Reject sequential digits
  if (["1234567890", "9876543210", "0123456789"].includes(num)) return false;

  return true;
};
