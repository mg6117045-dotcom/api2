const express = require('express');
const pool = require('./db');
const app = express();
app.use(express.json());

app.get('/hola-mundo', (req, res) => {
  res.send('Hello World!');
});

/*
CREATE TABLE personas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido_paterno VARCHAR(100) NOT NULL,
  apellido_materno VARCHAR(100) NOT NULL
);
*/

// =====================
// RUTAS: PERSONAS
// =====================

// 1. OBTENER TODAS LAS PERSONAS
app.get('/personas', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM personas');
    res.json(resultado.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. OBTENER UNA PERSONA POR ID
app.get('/personas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM personas WHERE id = $1', [id]);
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Persona no encontrada' });
    res.json(resultado.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CREAR UNA PERSONA
app.post('/personas', async (req, res) => {
  try {
    const { nombre, apellido_paterno, apellido_materno } = req.body;
    const nueva = await pool.query(
      `INSERT INTO personas (nombre, apellido_paterno, apellido_materno)
       VALUES ($1, $2, $3) RETURNING *`,
      [nombre, apellido_paterno, apellido_materno]
    );
    res.status(201).json(nueva.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. ELIMINAR UNA PERSONA
app.delete('/personas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM personas WHERE id = $1', [id]);
    res.json({ mensaje: 'Persona eliminada correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. ACTUALIZAR PERSONA COMPLETA
app.put('/personas/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, apellido_paterno, apellido_materno } = req.body;
  try {
    const resultado = await pool.query(
      `UPDATE personas
       SET nombre = $1, apellido_paterno = $2, apellido_materno = $3
       WHERE id = $4 RETURNING *`,
      [nombre, apellido_paterno, apellido_materno, id]
    );
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Persona no encontrada' });
    res.json({ mensaje: 'Actualizado con éxito', persona: resultado.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. ACTUALIZAR PERSONA PARCIAL
app.patch('/personas/:id', async (req, res) => {
  const { id } = req.params;
  const campos = req.body;

  if (Object.keys(campos).length === 0)
    return res.status(400).json({ error: 'No se enviaron campos para actualizar' });

  try {
    const llaves = Object.keys(campos);
    const valores = Object.values(campos);
    const setQuery = llaves.map((llave, i) => `${llave} = $${i + 1}`).join(', ');
    const resultado = await pool.query(
      `UPDATE personas SET ${setQuery} WHERE id = $${llaves.length + 1} RETURNING *`,
      [...valores, id]
    );
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Persona no encontrada' });
    res.json({ mensaje: 'Campo(s) actualizado(s) con éxito', persona: resultado.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5101;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
