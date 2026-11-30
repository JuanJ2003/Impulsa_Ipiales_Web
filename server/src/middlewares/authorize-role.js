function authorizeRole(...rolesPermitidos) {
    const roles = rolesPermitidos.flat();

    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.rol)) {
            return res.status(403).json({
                message: 'No tiene permisos para realizar esta acción.',
            });
        }

        return next();
    };
}

module.exports = authorizeRole;

