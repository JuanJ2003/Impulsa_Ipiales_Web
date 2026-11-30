const pool = require('../../database/pool');

async function obtenerResumen() {
    const [empRows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM emprendimientos
         WHERE estado = 'pendiente_revision'`
    );

    const [pubRows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM productos_servicios
         WHERE estado = 'pendiente_revision'`
    );

    const [repRows] = await pool.execute(
        `SELECT
            SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) AS pendientes,
            SUM(CASE WHEN estado = 'en_revision' THEN 1 ELSE 0 END) AS en_revision
         FROM reportes
         WHERE estado IN ('pendiente', 'en_revision')`
    );

    const emprendimientosPendientes = Number(empRows[0]?.total ?? 0);
    const publicacionesPendientes = Number(pubRows[0]?.total ?? 0);
    const reportesPendientes = Number(repRows[0]?.pendientes ?? 0);
    const reportesEnRevision = Number(repRows[0]?.en_revision ?? 0);

    return {
        emprendimientosPendientes,
        publicacionesPendientes,
        reportesPendientes,
        reportesEnRevision,
        reportesActivos: reportesPendientes + reportesEnRevision,
    };
}

async function listarEmprendimientos(estado) {
    let sql = `
        SELECT
            e.id_emprendimiento,
            e.nombre,
            e.descripcion,
            e.telefono,
            e.correo_contacto,
            e.direccion,
            e.imagen_url,
            e.estado,
            e.fecha_publicacion,
            e.fecha_creacion,
            e.id_categoria_emprendimiento,
            ce.nombre AS categoria,
            u.id_usuario,
            u.nombre AS propietario_nombre,
            u.correo AS propietario_correo
        FROM emprendimientos e
        INNER JOIN usuarios u ON u.id_usuario = e.id_usuario
        LEFT JOIN categorias_emprendimientos ce
            ON ce.id_categoria_emprendimiento = e.id_categoria_emprendimiento
    `;
    const params = [];

    if (estado) {
        sql += ` WHERE e.estado = ?`;
        params.push(estado);
    }

    sql += ` ORDER BY e.fecha_creacion DESC, e.id_emprendimiento DESC LIMIT 100`;

    const [rows] = await pool.execute(sql, params);

    return rows.map((row) => ({
        id_emprendimiento: row.id_emprendimiento,
        nombre: row.nombre,
        descripcion: row.descripcion,
        telefono: row.telefono,
        correo_contacto: row.correo_contacto,
        direccion: row.direccion,
        imagen_url: row.imagen_url,
        estado: row.estado,
        fecha_publicacion: row.fecha_publicacion,
        fecha_creacion: row.fecha_creacion,
        id_categoria_emprendimiento: row.id_categoria_emprendimiento,
        categoria: row.categoria || 'Sin categoría',
        propietario_nombre: row.propietario_nombre,
        propietario_correo: row.propietario_correo,
        propietario: {
            id_usuario: row.id_usuario,
            nombre: row.propietario_nombre,
            correo: row.propietario_correo,
        },
    }));
}

async function listarPublicaciones(estado) {
    let sql = `
        SELECT
            ps.id_producto,
            ps.id_emprendimiento,
            ps.id_categoria_publicacion,
            ps.tipo,
            ps.nombre,
            ps.descripcion,
            ps.precio,
            ps.imagen_url,
            ps.estado,
            ps.fecha_publicacion,
            ps.fecha_creacion,
            e.nombre AS emprendimiento_nombre,
            cp.nombre AS categoria
        FROM productos_servicios ps
        INNER JOIN emprendimientos e ON e.id_emprendimiento = ps.id_emprendimiento
        LEFT JOIN categorias_publicaciones cp
            ON cp.id_categoria_publicacion = ps.id_categoria_publicacion
    `;
    const params = [];

    if (estado) {
        sql += ` WHERE ps.estado = ?`;
        params.push(estado);
    }

    sql += ` ORDER BY ps.fecha_creacion DESC, ps.id_producto DESC LIMIT 100`;

    const [rows] = await pool.execute(sql, params);

    return rows.map((row) => ({
        id_producto: row.id_producto,
        id_emprendimiento: row.id_emprendimiento,
        id_categoria_publicacion: row.id_categoria_publicacion,
        tipo: row.tipo,
        nombre: row.nombre,
        descripcion: row.descripcion,
        precio: row.precio !== null ? Number(row.precio) : null,
        imagen_url: row.imagen_url,
        emprendimiento_nombre: row.emprendimiento_nombre,
        categoria: row.categoria || 'Sin categoría',
        estado: row.estado,
        fecha_publicacion: row.fecha_publicacion,
        fecha_creacion: row.fecha_creacion,
    }));
}

async function listarReportes(estado) {
    let sql = `
        SELECT
            r.id_reporte,
            r.id_emprendimiento,
            r.id_producto,
            r.motivo,
            r.descripcion,
            r.estado,
            r.notas_resolucion,
            r.fecha_resolucion,
            r.fecha_creacion,
            e.nombre AS emprendimiento_nombre,
            e.estado AS emprendimiento_estado,
            ps.nombre AS producto_nombre,
            ps.tipo AS producto_tipo,
            ps.estado AS producto_estado,
            ep.nombre AS producto_emprendimiento_nombre,
            ua.nombre AS administrador_resolucion_nombre
        FROM reportes r
        LEFT JOIN emprendimientos e ON e.id_emprendimiento = r.id_emprendimiento
        LEFT JOIN productos_servicios ps ON ps.id_producto = r.id_producto
        LEFT JOIN emprendimientos ep ON ep.id_emprendimiento = ps.id_emprendimiento
        LEFT JOIN usuarios ua ON ua.id_usuario = r.id_administrador_resolucion
    `;
    const params = [];

    if (estado) {
        sql += ` WHERE r.estado = ?`;
        params.push(estado);
    }

    sql += ` ORDER BY r.fecha_creacion DESC, r.id_reporte DESC LIMIT 100`;

    const [rows] = await pool.execute(sql, params);

    return rows.map((row) => {
        const esEmprendimiento = row.id_emprendimiento !== null;
        return {
            id_reporte: row.id_reporte,
            motivo: row.motivo,
            descripcion: row.descripcion,
            estado: row.estado,
            fecha_creacion: row.fecha_creacion,
            fecha_resolucion: row.fecha_resolucion,
            notas_resolucion: row.notas_resolucion,
            administrador_resolucion_nombre: row.administrador_resolucion_nombre || null,
            id_emprendimiento: row.id_emprendimiento,
            id_producto: row.id_producto,
            tipo_objetivo: esEmprendimiento ? 'emprendimiento' : 'producto',
            id_objetivo: esEmprendimiento ? row.id_emprendimiento : row.id_producto,
            objetivo: {
                tipo: esEmprendimiento ? 'emprendimiento' : 'producto',
                id: esEmprendimiento ? row.id_emprendimiento : row.id_producto,
                nombre: esEmprendimiento ? row.emprendimiento_nombre : row.producto_nombre,
                subtipo: esEmprendimiento ? 'negocio' : row.producto_tipo,
                estado: esEmprendimiento ? row.emprendimiento_estado : row.producto_estado,
                emprendimiento: esEmprendimiento
                    ? row.emprendimiento_nombre
                    : row.producto_emprendimiento_nombre,
            },
        };
    });
}

async function listarHistorial() {
    const [rows] = await pool.execute(
        `SELECT
            am.id_accion,
            am.id_administrador,
            u.nombre AS administrador_nombre,
            am.id_reporte,
            am.id_emprendimiento,
            am.id_producto,
            am.accion,
            am.detalle,
            am.fecha_accion,
            e.nombre AS emprendimiento_nombre,
            ps.nombre AS producto_nombre,
            ps.tipo AS producto_tipo
         FROM acciones_moderacion am
         INNER JOIN usuarios u ON u.id_usuario = am.id_administrador
         LEFT JOIN emprendimientos e ON e.id_emprendimiento = am.id_emprendimiento
         LEFT JOIN productos_servicios ps ON ps.id_producto = am.id_producto
         ORDER BY am.fecha_accion DESC, am.id_accion DESC
         LIMIT 100`
    );

    return rows.map((row) => {
        const esEmprendimiento = row.id_emprendimiento !== null;
        return {
            id_accion: row.id_accion,
            id_administrador: row.id_administrador,
            administrador_nombre: row.administrador_nombre,
            id_reporte: row.id_reporte,
            id_emprendimiento: row.id_emprendimiento,
            id_producto: row.id_producto,
            tipo_elemento: esEmprendimiento ? 'emprendimiento' : 'producto',
            id_objetivo: esEmprendimiento ? row.id_emprendimiento : row.id_producto,
            nombre_objetivo: esEmprendimiento ? row.emprendimiento_nombre : row.producto_nombre,
            accion: row.accion,
            detalle: row.detalle,
            fecha_accion: row.fecha_accion,
        };
    });
}

async function ejecutarAccionModeracion({
    idAdministrador,
    tipoObjetivo,
    idObjetivo,
    accion,
    nuevoEstado,
    detalle,
    idReporte,
}) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        if (tipoObjetivo === 'emprendimiento') {
            const [empRows] = await connection.execute(
                `SELECT id_emprendimiento, estado
                 FROM emprendimientos
                 WHERE id_emprendimiento = ?
                 FOR UPDATE`,
                [idObjetivo]
            );

            if (empRows.length === 0) {
                const error = new Error('El emprendimiento especificado no existe.');
                error.statusCode = 404;
                throw error;
            }

            if (nuevoEstado === 'publicado') {
                await connection.execute(
                    `UPDATE emprendimientos
                     SET estado = 'publicado',
                         fecha_publicacion = COALESCE(fecha_publicacion, NOW())
                     WHERE id_emprendimiento = ?`,
                    [idObjetivo]
                );
            } else {
                await connection.execute(
                    `UPDATE emprendimientos
                     SET estado = ?
                     WHERE id_emprendimiento = ?`,
                    [nuevoEstado, idObjetivo]
                );
            }
        } else {
            const [prodRows] = await connection.execute(
                `SELECT id_producto, estado
                 FROM productos_servicios
                 WHERE id_producto = ?
                 FOR UPDATE`,
                [idObjetivo]
            );

            if (prodRows.length === 0) {
                const error = new Error('La publicación especificada no existe.');
                error.statusCode = 404;
                throw error;
            }

            if (nuevoEstado === 'publicado') {
                await connection.execute(
                    `UPDATE productos_servicios
                     SET estado = 'publicado',
                         fecha_publicacion = COALESCE(fecha_publicacion, NOW())
                     WHERE id_producto = ?`,
                    [idObjetivo]
                );
            } else {
                await connection.execute(
                    `UPDATE productos_servicios
                     SET estado = ?
                     WHERE id_producto = ?`,
                    [nuevoEstado, idObjetivo]
                );
            }
        }

        if (idReporte) {
            const [repRows] = await connection.execute(
                `SELECT id_reporte
                 FROM reportes
                 WHERE id_reporte = ?
                 FOR UPDATE`,
                [idReporte]
            );

            if (repRows.length === 0) {
                const error = new Error('El reporte asociado no existe.');
                error.statusCode = 404;
                throw error;
            }
        }

        const idEmprendimiento = tipoObjetivo === 'emprendimiento' ? idObjetivo : null;
        const idProducto = tipoObjetivo === 'producto' ? idObjetivo : null;

        const [insertResult] = await connection.execute(
            `INSERT INTO acciones_moderacion (
                id_administrador,
                id_reporte,
                id_emprendimiento,
                id_producto,
                accion,
                detalle
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
                idAdministrador,
                idReporte || null,
                idEmprendimiento,
                idProducto,
                accion,
                detalle || null,
            ]
        );

        if (idReporte) {
            const notasResolucion =
                detalle || `Reporte resuelto mediante acción administrativa: ${accion}.`;
            await connection.execute(
                `UPDATE reportes
                 SET estado = 'resuelto',
                     id_administrador_resolucion = ?,
                     notas_resolucion = ?,
                     fecha_resolucion = NOW()
                 WHERE id_reporte = ?`,
                [idAdministrador, notasResolucion, idReporte]
            );
        }

        await connection.commit();

        return {
            id_accion: insertResult.insertId,
            tipoObjetivo,
            idObjetivo,
            accion,
            nuevoEstado,
            idReporte: idReporte || null,
            detalle: detalle || null,
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function obtenerReportePorId(idReporte) {
    const [rows] = await pool.execute(
        `SELECT id_reporte, estado, notas_resolucion, fecha_resolucion
         FROM reportes
         WHERE id_reporte = ?
         LIMIT 1`,
        [idReporte]
    );

    return rows[0] || null;
}

async function actualizarEstadoReporte({
    idReporte,
    idAdministrador,
    estado,
    notasResolucion,
}) {
    if (estado === 'resuelto' || estado === 'descartado') {
        await pool.execute(
            `UPDATE reportes
             SET estado = ?,
                 id_administrador_resolucion = ?,
                 notas_resolucion = ?,
                 fecha_resolucion = NOW()
             WHERE id_reporte = ?`,
            [estado, idAdministrador, notasResolucion || null, idReporte]
        );
    } else {
        await pool.execute(
            `UPDATE reportes
             SET estado = ?,
                 id_administrador_resolucion = ?,
                 notas_resolucion = COALESCE(?, notas_resolucion)
             WHERE id_reporte = ?`,
            [estado, idAdministrador, notasResolucion || null, idReporte]
        );
    }

    return obtenerReportePorId(idReporte);
}

module.exports = {
    obtenerResumen,
    listarEmprendimientos,
    listarPublicaciones,
    listarReportes,
    listarHistorial,
    ejecutarAccionModeracion,
    obtenerReportePorId,
    actualizarEstadoReporte,
};

