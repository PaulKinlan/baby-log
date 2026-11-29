export const correctISOTime = (date) => {
  if (!!date == false) {
    return;
  }
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return;
  }
  const tzoffset = parsed.getTimezoneOffset() * 60000;
  return new Date(parsed - tzoffset)
    .toISOString()
    .replace(/:(\d+).(\d+)Z$/, "");
};

export const getDate = (date) => {
  if (!!date == false) {
    return;
  }

  if (date instanceof Date === false) date = new Date(date);
  if (Number.isNaN(date.getTime())) {
    return;
  }
  return `${date.getFullYear()}-${(date.getMonth() + 1)
    .toString()
    .padStart(2, 0)}-${date.getDate().toString().padStart(2, 0)}`;
};

export const getTime = (date) => {
  if (!!date == false) {
    return;
  }

  if (date instanceof Date === false) date = new Date(date);
  if (Number.isNaN(date.getTime())) {
    return;
  }
  return `${date
    .getHours()
    .toString()
    .padStart(2, 0)}:${date.getMinutes().toString().padStart(2, 0)}`;
};
