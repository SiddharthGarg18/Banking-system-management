// Tiny input validator.
// Example: validate({ phone: { required: true, pattern: /^\d{10}$/, message: 'Phone must be 10 digits' } })
module.exports = function validate(schema) {
  return (req, res, next) => {
    const errors = [];
    for (const [field, rule] of Object.entries(schema)) {
      let value = req.body[field];
      const empty = value === undefined || value === null || String(value).trim() === '';
      if (empty) {
        if (rule.required) errors.push(`${rule.label || field} is required`);
        continue;
      }
      const name = rule.label || field;
      if (rule.type === 'int' || rule.type === 'number') {
        const num = Number(value);
        if (!Number.isFinite(num) || (rule.type === 'int' && !Number.isInteger(num))) {
          errors.push(`${name} must be a valid ${rule.type === 'int' ? 'whole number' : 'number'}`);
          continue;
        }
        if (rule.min !== undefined && num < rule.min) errors.push(`${name} must be at least ${rule.min}`);
        if (rule.max !== undefined && num > rule.max) errors.push(`${name} must not exceed ${rule.max}`);
        if (rule.maxDecimals !== undefined && Math.round(num * 10 ** rule.maxDecimals) / 10 ** rule.maxDecimals !== num)
          errors.push(`${name} can have at most ${rule.maxDecimals} decimal places`);
      } else {
        value = String(value).trim();
        req.body[field] = value; // store the trimmed text
        if (rule.pattern && !rule.pattern.test(value)) errors.push(rule.message || `${name} is invalid`);
        if (rule.maxLength && value.length > rule.maxLength) errors.push(`${name} is too long`);
        if (rule.oneOf && !rule.oneOf.includes(value)) errors.push(`${name} must be one of: ${rule.oneOf.join(', ')}`);
      }
    }
    if (errors.length) return res.status(400).json({ message: errors[0], errors });
    next();
  };
};
