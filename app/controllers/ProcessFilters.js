exports.processFilters = (filter) => {
  return filter?.reduce((acc, { field, operator, value }) => {
    const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/;

    const getDateRange = (dateString) => {
      const date = new Date(dateString);
      const start = new Date(date.setUTCHours(0, 0, 0, 0));
      const end = new Date(date.setUTCHours(23, 59, 59, 999));
      return { start, end };
    };

    const parsedValue = (value) => (isNaN(value) ? value : parseInt(value, 10));
    let start, end;
    switch (operator) {
      case "is":
      case "=":
        if (value === undefined || value === "") break;
        else if (value === "false") {
          acc[field] = 0;
        } else if (value === "true") {
          acc[field] = 1;
        } else if (datePattern.test(value)) {
          ({ start, end } = getDateRange(value));
          acc[field] = { $gte: start, $lt: end };
        } else {
          const parsed = parsedValue(value);
          if (typeof parsed === "number") {
            acc[field] = parseInt(value, 10);
          } else {
            acc[field] = value;
          }
        }
        break;
      case "not":
      case "!=":
        if (value === undefined || value === "") break;
        else if (value === "true") {
          acc[field] = { $ne: 1 };
        } else if (value === "false") {
          acc[field] = { $ne: 0 };
        } else if (datePattern.test(value)) {
          ({ start, end } = getDateRange(value));
          acc[field] = { $not: { $gte: start, $lte: end } };
        } else {
          const parsed = parsedValue(value);
          if (typeof parsed === "number") {
            acc[field] = { $ne: parsed };
          } else {
            acc[field] = { $ne: value };
          }
        }
        break;
      case "equals":
        acc[field] = value;
        break;
      case "contains":
        if (!value) break;
        acc[field] = { $regex: value, $options: "i" };
        break;
      case "notContains":
        if (!value) break;
        acc[field] = { $not: { $regex: value, $options: "i" } };
        break;
      case "containsAnyOf":
        if (!Array.isArray(value) || value.length === 0) break;
        acc[field] = { $in: value.map((v) => new RegExp(v, "i")) };
        break;
      case "notContains":
        if (!value) break;
        acc[field] = { $not: { $regex: value, $options: "i" } };
        break;
      case "containsAnyOf":
        if (!Array.isArray(value) || value.length === 0) break;
        acc[field] = { $in: value.map((v) => new RegExp(v, "i")) };
        break;
      case "startsWith":
        acc[field] = { $regex: `^${value}`, $options: "i" };
        break;
      case "endsWith":
        acc[field] = { $regex: `${value}$`, $options: "i" };
        break;
      case "isEmpty":
        acc[field] = { $exists: true, $eq: "" };
        break;
      case "isNotEmpty":
        acc[field] = { $exists: true, $ne: "" };
        break;
      case "isAnyOf":
        if (typeof value === "string") {
          acc[field] = { $in: value.split(",") };
        } else if (Array.isArray(value)) {
          acc[field] = { $in: value };
        }
        break;
      case "after":
        ({ start, end } = getDateRange(value));
        acc[field] = { $gt: new Date(end) };
        break;
      case "onOrAfter":
        ({ start, end } = getDateRange(value));
        acc[field] = { $gte: new Date(start) };
        break;
      case "before":
        ({ start, end } = getDateRange(value));
        acc[field] = { $lt: new Date(start) };
        break;
      case "onOrBefore":
        ({ start, end } = getDateRange(value));
        acc[field] = { $lte: new Date(end) };
        break;
      case ">":
        acc[field] = { $gt: parseInt(value, 10) };
        break;
      case ">=":
        acc[field] = { $gte: parseInt(value, 10) };
        break;
      case "<":
        acc[field] = { $lt: parseInt(value, 10) };
        break;
      case "<=":
        acc[field] = { $lte: parseInt(value, 10) };
        break;
      default:
        console.warn("Unsupported operator:", operator);
        break;
    }
    return acc;
  }, {});
};
