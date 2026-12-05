// Strips MongoDB operator keys ($...) and dotted keys from user input (NoSQL injection protection).
const clean = (o) => {
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      if (k.startsWith('$') || k.includes('.')) delete o[k];
      else clean(o[k]);
    }
  }
  return o;
};
export const sanitize = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
