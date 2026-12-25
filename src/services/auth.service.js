// ============================================================
// auth.service.js
// Lógica de autenticación
// // ============================================================

const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');

const SALT_ROUNDS = 10; // Factor de costo bcrypt (recomendado: 10-12)

// Cifrar contraseña
 
const hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
};

// Comparar contraseña con el hash guardado

const comparePassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

// Genera un token JWT

const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'GA8-App',
  });
};

// Registrar usuario nuevo
  
const registerUser = async (userData, userRepository) => {
  const { nombre, email, password } = userData;   // el rol ya no se toma del cuerpo

  if (!nombre?.trim() || !email?.trim() || !password)
    throw new Error('Nombre, correo y contraseña son obligatorios.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error('El correo electrónico no es válido.');
  if (password.length < 8)
    throw new Error('La contraseña debe tener al menos 8 caracteres.');

  const existing = await userRepository.findByEmail(email.trim());
  if (existing) throw new Error('El correo electrónico ya está registrado.');

  const hashedPassword = await hashPassword(password);
  const newUser = await userRepository.create({
    nombre: nombre.trim(),
    email: email.trim(),
    password: hashedPassword,
    rol: 'cliente',        // todo registro público entra con el rol mínimo
  });

  return { id: newUser.id, nombre: newUser.nombre, email: newUser.email };
};

// Iniciar sesión
const loginUser = async (email, password, userRepository) => {
  // 1. Buscar usuario por email
  const user = await userRepository.findByEmail(email);
  if (!user) {
    throw new Error('Credenciales incorrectas.'); // Mensaje genérico por seguridad
  }

    const isMatch = await comparePassword(password, user.clave);
  if (!isMatch) {
    throw new Error('Credenciales incorrectas.');
  }

  const token = generateToken({ id: user.id, email: user.correo, rol: user.rol });

  return {
    token,
    user: { id: user.id, nombre: user.nombre, email: user.correo, rol: user.rol },
  };
};

module.exports = { hashPassword, comparePassword, generateToken, registerUser, loginUser };
