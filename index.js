const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const path = require('path');

const app = express();
const db = new sqlite3.Database('./crm.db');

// Crear tabla si no existe
const createTable = `CREATE TABLE IF NOT EXISTS registros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  numero TEXT NOT NULL,
  fecha DATETIME DEFAULT CURRENT_TIMESTAMP
)`;
db.run(createTable);


// Configuración de sesión
app.use(session({
  secret: 'crm_secreto_seguro',
  resave: false,
  saveUninitialized: false
}));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static('public'));

// Ruta para recibir datos del formulario
app.post('/api/registro', (req, res) => {
  const { nombre, email, numero } = req.body;
  if (!nombre || !email || !numero) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
  }
  db.run(
    'INSERT INTO registros (nombre, email, numero) VALUES (?, ?, ?)',
    [nombre, email, numero],
    function (err) {
      if (err) return res.status(500).json({ error: 'Error al guardar.' });
      res.json({ success: true });
    }
  );
});


// Página de login
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Procesar login
app.post('/login', (req, res) => {
  const { usuario, contrasena } = req.body;
  if (usuario === 'lancelot' && contrasena === '1355') {
    req.session.autenticado = true;
    return res.redirect('/registros');
  }
  res.send('<script>alert("Usuario o contraseña incorrectos");window.location="/login";</script>');
});

// Middleware de autenticación
function protegido(req, res, next) {
  if (req.session.autenticado) return next();
  res.redirect('/login');
}

// Página protegida para ver registros
app.get('/registros', protegido, (req, res) => {
  db.all('SELECT * FROM registros ORDER BY fecha DESC', [], (err, rows) => {
    if (err) return res.status(500).send('Error al obtener registros');
    let html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Registros recibidos</title>
    <link href='https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&display=swap' rel='stylesheet'>
    <style>
      body { font-family: 'Montserrat', Arial, sans-serif; background: linear-gradient(120deg, #6dd5fa, #2980b9, #fff); min-height: 100vh; margin: 0; }
      .container { max-width: 900px; margin: 50px auto; background: #fff; padding: 40px 30px; border-radius: 16px; box-shadow: 0 8px 32px rgba(44,62,80,0.15); }
      h2 { text-align: center; color: #2980b9; margin-bottom: 30px; font-weight: 700; letter-spacing: 1px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
      th, td { padding: 12px 8px; border-bottom: 1px solid #e1e1e1; text-align: left; }
      th { background: #6dd5fa; color: #fff; font-weight: 700; }
      tr:nth-child(even) { background: #f4f8fb; }
      tr:hover { background: #eaf6fb; }
      .logout { display: inline-block; padding: 10px 22px; background: linear-gradient(90deg, #2980b9, #6dd5fa); color: #fff; border: none; border-radius: 8px; font-size: 1rem; font-weight: 700; text-decoration: none; transition: background 0.2s; margin-top: 10px; }
      .logout:hover { background: linear-gradient(90deg, #2574a9, #48b1f3); }
      .footer { text-align: center; margin-top: 18px; color: #b2bec3; font-size: 0.95rem; }
    </style></head><body><div class="container">
    <h2>Registros recibidos</h2>
    <table><tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Número</th><th>Fecha</th></tr>`;
    rows.forEach(r => {
      html += `<tr><td>${r.id}</td><td>${r.nombre}</td><td>${r.email}</td><td>${r.numero}</td><td>${r.fecha}</td></tr>`;
    });
    html += `</table><a class="logout" href="/logout">Cerrar sesión</a><div class="footer">CRM Seguro &copy; 2025</div></div></body></html>`;
    res.send(html);
  });
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

// Servir el formulario
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'formulario.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});
