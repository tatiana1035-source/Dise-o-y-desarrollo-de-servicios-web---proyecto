const db = require('../config/db');

const normalizarCodigo = (valor) => String(valor ?? '').trim();

// Buscar producto por código de barras (en producto y en la tabla codigos)
exports.buscarPorCodigo = async (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo);
  if (!codigo) return res.status(400).json({ message: 'El código es obligatorio' });

  const sql = `SELECT p.*, c.nombre AS categoria, pr.nombre AS proveedor
               FROM producto p
               LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
               LEFT JOIN proveedores pr ON p.id_proveedor = pr.id_proveedor
               WHERE p.codigo_producto = ?
                  OR p.id_producto IN (SELECT id_producto FROM codigos WHERE codigo = ?)
               LIMIT 1`;
  try {
    const [results] = await db.query(sql, [codigo, codigo]);
    if (!results.length) return res.status(404).json({ message: 'Producto no encontrado con ese código' });
    res.json(results[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// Actualizar cantidad por código de barras (cambia el stock y registra el movimiento)
exports.actualizarCantidadPorCodigo = async (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo);
  const { cantidad, tipo, id_almacen } = req.body;

  if (!codigo) return res.status(400).json({ message: 'El código es obligatorio' });
  if (!['entrada', 'salida'].includes(tipo))
    return res.status(400).json({ message: "El tipo debe ser 'entrada' o 'salida'" });
  if (!Number.isInteger(cantidad) || cantidad <= 0)
    return res.status(400).json({ message: 'La cantidad debe ser un número entero mayor que 0' });
  if (!Number.isInteger(id_almacen) || id_almacen <= 0)
    return res.status(400).json({ message: 'El almacén (id_almacen) es obligatorio' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [prod] = await conn.query(
      `SELECT id_producto, cantidad, stock_minimo, (activo = 1) AS activo
         FROM producto
        WHERE codigo_producto = ?
           OR id_producto IN (SELECT id_producto FROM codigos WHERE codigo = ?)
        LIMIT 1 FOR UPDATE`,
      [codigo, codigo]
    );
    if (!prod.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    const p = prod[0];
    if (!p.activo) {
      await conn.rollback();
      return res.status(409).json({ message: 'El producto está inactivo' });
    }
    if (tipo === 'salida' && p.cantidad < cantidad) {
      await conn.rollback();
      return res.status(409).json({ message: 'Stock insuficiente para la salida' });
    }

    const nueva = tipo === 'entrada' ? p.cantidad + cantidad : p.cantidad - cantidad;
    await conn.query('UPDATE producto SET cantidad = ? WHERE id_producto = ?', [nueva, p.id_producto]);
    await conn.query(
      'INSERT INTO movimientos (id_producto, id_almacen, tipo, cantidad, id_usuario) VALUES (?, ?, ?, ?, ?)',
      [p.id_producto, id_almacen, tipo, cantidad, req.user?.id ?? null]
    );
    await conn.commit();

    res.json({
      message: `Cantidad actualizada correctamente (${tipo})`,
      cantidad_actual: nueva,
      stock_bajo: nueva <= p.stock_minimo
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_NO_REFERENCED_ROW_2')
      return res.status(400).json({ message: 'El almacén indicado no existe' });
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  } finally {
    conn.release();
  }
};

// Listar todos los códigos
exports.listarCodigos = async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM codigos');
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// Crear código
exports.crearCodigo = async (req, res) => {
  const id_producto = Number(req.body.id_producto);
  const codigo = normalizarCodigo(req.body.codigo);
  const tipo = String(req.body.tipo || 'barras').trim();

  if (!Number.isInteger(id_producto) || id_producto <= 0)
    return res.status(400).json({ message: 'id_producto es obligatorio y debe ser un número entero' });
  if (!codigo || codigo.length > 100)
    return res.status(400).json({ message: 'El código es obligatorio (máximo 100 caracteres)' });

  try {
    const [otro] = await db.query(
      'SELECT id_producto FROM producto WHERE codigo_producto = ? AND id_producto <> ?',
      [codigo, id_producto]
    );
    if (otro.length) return res.status(409).json({ message: 'Ese código ya pertenece a otro producto' });

    const [result] = await db.query(
      'INSERT INTO codigos (id_producto, codigo, tipo) VALUES (?, ?, ?)',
      [id_producto, codigo, tipo]
    );
    res.status(201).json({ id_codigo: result.insertId, id_producto, codigo, tipo });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'El código ya está registrado' });
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(404).json({ message: 'El producto no existe' });
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// Eliminar código
exports.eliminarCodigo = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'Id inválido' });
  try {
    const [result] = await db.query('DELETE FROM codigos WHERE id_codigo = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Código no encontrado' });
    res.json({ message: 'Código eliminado correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};