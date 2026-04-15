const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const app = express();
app.use(express.json());
app.use(cors());

const SECRET = "secret123";

// ----- DATABASE -----
const db = new sqlite3.Database('./meteo.db');

db.run(`
CREATE TABLE IF NOT EXISTS data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    temperature REAL,
    humidite REAL,
    date TEXT
)
`);

// ----- AUTH -----
app.post('/login', (req, res) => {
    const token = jwt.sign({ user: "admin" }, SECRET, { expiresIn: '1h' });
    res.json({ token });
});

function verifyToken(req, res, next) {
    const token = req.headers['authorization'];
    if (!token) return res.sendStatus(403);

    jwt.verify(token, SECRET, (err) => {
        if (err) return res.sendStatus(403);
        next();
    });
}

// ----- CRUD -----

// Ajouter donnée
app.post('/data', verifyToken, (req, res) => {
    const { temperature, humidite } = req.body;
    const date = new Date().toISOString();

    db.run(
        "INSERT INTO data (temperature, humidite, date) VALUES (?, ?, ?)",
        [temperature, humidite, date],
        function(err) {
            if (err) return res.status(500).send(err);
            res.json({ id: this.lastID });
        }
    );
});

// Lire données
app.get('/data', verifyToken, (req, res) => {
    db.all("SELECT * FROM data", [], (err, rows) => {
        if (err) return res.status(500).send(err);
        res.json(rows);
    });
});

// Supprimer
app.delete('/data/:id', verifyToken, (req, res) => {
    db.run("DELETE FROM data WHERE id = ?", req.params.id, function(err) {
        if (err) return res.status(500).send(err);
        res.json({ deleted: this.changes });
    });
});

// ----- PAGE HTML -----
app.get('/meteo', (req, res) => {
    res.send(`
        <h1>Météo</h1>
        <p>API fonctionnelle ✅</p>
    `);
});

// ----- SWAGGER -----
const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "API Météo",
    version: "1.0.0"
  }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ----- PORT (IMPORTANT POUR RENDER) -----
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Serveur lancé");
});