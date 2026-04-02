const ROLES = {
  viewer: 'viewer',
  analyst: 'analyst',
  admin: 'admin',
};

const ROLE_HIERARCHY = {
  viewer: 1,
  analyst: 2,
  admin: 3,
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userRole = req.user.role;
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }

    next();
  };
};

const hasRole = (userRole, requiredRole) => {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
};

const canAccessUser = (currentUser, targetUser) => {
  if (currentUser.role === 'admin' || currentUser.role === 'analyst') {
    return true;
  }

  return targetUser._id.toString() === currentUser._id.toString();
};

const canModifyUser = (currentUser, targetUser) => {
  if (currentUser.role === 'admin') {
    return true;
  }

  return targetUser._id.toString() === currentUser._id.toString();
};

const canModifyRecord = (currentUser, record) => {
  if (currentUser.role === 'admin') {
    return true;
  }

  if (currentUser.role === 'analyst') {
    return false;
  }

  return record.userId.toString() === currentUser._id.toString();
};

module.exports = {
  ROLES,
  ROLE_HIERARCHY,
  authorize,
  hasRole,
  canAccessUser,
  canModifyUser,
  canModifyRecord,
};
