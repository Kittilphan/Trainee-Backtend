exports.filterNullValues = (updateObject, exceptions = []) => {
  const filteredObject = {};

  for (const key in updateObject) {
    if (!exceptions.includes(key)) {
      if (updateObject[key] !== null && updateObject[key] !== undefined) {
        if (updateObject[key] === "undefined") filteredObject[key] = null;
        else if (Array.isArray(updateObject[key]) && updateObject[key]?.length === 1 && updateObject[key][0] === "") {
          filteredObject[key] = [];
        } else filteredObject[key] = updateObject[key];
      }
    } else if (updateObject[key] !== undefined) {
      filteredObject[key] = updateObject[key];
    }
  }
  return filteredObject;
};
