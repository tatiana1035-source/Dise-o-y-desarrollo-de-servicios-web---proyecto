const express = require('express');
const router = express.Router();
const codigosController = require('../controllers/codigosController');

/**
 * @swagger
 * tags:
 *   name: Códigos
 *   description: Lectura y gestión de códigos de barras
 */

/**
 * @swagger
 * /codigos:
 *   get:
 *     summary: Listar todos los códigos registrados
 *     tags: [Códigos]
 *     responses:
 *       200:
 *         description: Lista de códigos
 */
router.get('/', codigosController.listarCodigos);

/**
 * @swagger
 * /codigos:
 *   post:
 *     summary: Registrar un código de barras para un producto
 *     tags: [Códigos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [id_producto, codigo]
 *             properties:
 *               id_producto:
 *                 type: integer
 *               codigo:
 *                 type: string
 *                 example: "7701234567890"
 *               tipo:
 *                 type: string
 *                 example: "barras"
 *     responses:
 *       201:
 *         description: Código registrado correctamente
 *       400:
 *         description: Datos incompletos o inválidos
 *       404:
 *         description: El producto no existe
 *       409:
 *         description: El código ya está registrado
 */
router.post('/', codigosController.crearCodigo);

/**
 * @swagger
 * /codigos/{id}:
 *   delete:
 *     summary: Eliminar un código registrado
 *     tags: [Códigos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Código eliminado correctamente
 *       400:
 *         description: Id inválido
 *       404:
 *         description: Código no encontrado
 */
router.delete('/:id', codigosController.eliminarCodigo);

/**
 * @swagger
 * /codigos/{codigo}:
 *   get:
 *     summary: Buscar producto por código de barras
 *     tags: [Códigos]
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *         example: "7701234567890"
 *     responses:
 *       200:
 *         description: Producto encontrado
 *       400:
 *         description: Código vacío o inválido
 *       404:
 *         description: Producto no encontrado
 */
router.get('/:codigo', codigosController.buscarPorCodigo);

/**
 * @swagger
 * /codigos/{codigo}/cantidad:
 *   patch:
 *     summary: Actualizar cantidad por código de barras (registra el movimiento)
 *     tags: [Códigos]
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cantidad, tipo, id_almacen]
 *             properties:
 *               cantidad:
 *                 type: integer
 *                 minimum: 1
 *               tipo:
 *                 type: string
 *                 enum: [entrada, salida]
 *               id_almacen:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Cantidad actualizada correctamente
 *       400:
 *         description: Cantidad, tipo o almacén inválido
 *       404:
 *         description: Producto no encontrado
 *       409:
 *         description: Stock insuficiente o producto inactivo
 */
router.patch('/:codigo/cantidad', codigosController.actualizarCantidadPorCodigo);

module.exports = router;