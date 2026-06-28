const PermissionAuth = ({ roles = [], persons = [] }) => {
  return (req, res, next) => {
    const user = req.user;

    // Ensure req.user and user.roles exist
    if (!user || !user.roles) {
      return res.status(403).json({ message: "Forbidden: User not authenticated" });
    }

    // Convert persons to an array if it's not already
    if (!Array.isArray(persons)) {
      persons = [persons];
    }

    const personIds = persons.map((person) => person._id);

    // Check for role-based permission
    const hasRolePermission = roles.length > 0 && roles.some((role) => user.roles.includes(role));

    // Check for person-based permission
    const hasPersonPermission = persons.length > 0 && personIds.includes(user._id);

    // Determine overall permission
    const hasPermission = hasRolePermission || hasPersonPermission;

    if (hasPermission) {
      return next();
    } else {
      return res.status(403).json({ message: "Forbidden: Insufficient Permission" });
    }
  };
};

module.exports = { PermissionAuth };
