const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const connection = db.promise();

app.use(cors());
app.use(express.json());

// =====================================
// TEST BACKEND AND DATABASE
// =====================================

app.get("/", (req, res) => {
    res.send("WHS Beneficiary Tracker Backend is running!");
});

app.get("/test-db", (req, res) => {
    db.query("SHOW TABLES", (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// =====================================
// WHS MANAGEMENT
// =====================================

// Get all WHS
app.get("/api/whs", async (req, res) => {
    try {
        const [rows] = await connection.execute("SELECT * FROM whs");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add WHS
app.post("/api/whs", async (req, res) => {
    try {
        const { id, name, location, type, capacity, status } = req.body;

        await connection.execute(
            `INSERT INTO whs (id, name, location, type, capacity, status)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, name, location, type, capacity, status]
        );

        res.status(201).json({ message: "WHS saved successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete WHS
app.delete("/api/whs/:id", async (req, res) => {
    try {
        await connection.execute(
            "DELETE FROM whs WHERE id = ?",
            [req.params.id]
        );
        res.json({ message: "WHS deleted successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =====================================
// BENEFICIARY MANAGEMENT
// =====================================

// Get beneficiaries and their linked WHS IDs
app.get("/api/beneficiaries", async (req, res) => {
    try {
        const [rows] = await connection.execute(`
            SELECT
                b.id,
                b.name,
                b.phone,
                b.location,
                GROUP_CONCAT(DISTINCT bw.whs_id) AS whsIds
            FROM beneficiaries b
            LEFT JOIN beneficiary_whs bw
                ON b.id = bw.beneficiary_id
            GROUP BY b.id, b.name, b.phone, b.location
        `);

        const result = rows.map(b => ({
            ...b,
            whsIds: b.whsIds ? b.whsIds.split(",") : []
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add beneficiary and link selected WHS records
app.post("/api/beneficiaries", async (req, res) => {
    const { id, name, phone, location, whsIds } = req.body;

    if (!Array.isArray(whsIds) || whsIds.length === 0) {
        return res.status(400).json({
            error: "Please select at least one WHS."
        });
    }

    try {
        await connection.beginTransaction();

        await connection.execute(
            `INSERT INTO beneficiaries (id, name, phone, location)
             VALUES (?, ?, ?, ?)`,
            [id, name, phone || null, location]
        );

        for (const whsId of whsIds) {
            await connection.execute(
                `INSERT INTO beneficiary_whs (beneficiary_id, whs_id)
                 VALUES (?, ?)`,
                [id, whsId]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Beneficiary saved successfully!"
        });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    }
});

// Delete beneficiary
app.delete("/api/beneficiaries/:id", async (req, res) => {
    try {
        await connection.execute(
            "DELETE FROM beneficiaries WHERE id = ?",
            [req.params.id]
        );
        res.json({ message: "Beneficiary deleted successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =====================================
// WATER USAGE AND ACTIVITIES
// =====================================

// Get activities
app.get("/api/activities", async (req, res) => {
    try {
        const [rows] = await connection.execute(
            "SELECT * FROM activities"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add activity
app.post("/api/activities", async (req, res) => {
    try {
        const {
            id,
            beneficiaryId,
            whsId,
            type,
            date,
            description
        } = req.body;

        await connection.execute(
            `INSERT INTO activities
             (id, beneficiary_id, whs_id, type, date, description)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, beneficiaryId, whsId, type, date, description || null]
        );

        res.status(201).json({
            message: "Activity saved successfully!"
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete activity
app.delete("/api/activities/:id", async (req, res) => {
    try {
        await connection.execute(
            "DELETE FROM activities WHERE id = ?",
            [req.params.id]
        );
        res.json({ message: "Activity deleted successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =====================================
// BENEFIT TRACKING
// =====================================

// Get benefits
app.get("/api/benefits", async (req, res) => {
    try {
        const [rows] = await connection.execute(
            "SELECT * FROM benefits"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add benefit
app.post("/api/benefits", async (req, res) => {
    try {
        const {
            id,
            beneficiaryId,
            whsId,
            type,
            date,
            description
        } = req.body;

        await connection.execute(
            `INSERT INTO benefits
             (id, beneficiary_id, whs_id, type, date, description)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, beneficiaryId, whsId, type, date, description || null]
        );

        res.status(201).json({
            message: "Benefit saved successfully!"
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete benefit
app.delete("/api/benefits/:id", async (req, res) => {
    try {
        await connection.execute(
            "DELETE FROM benefits WHERE id = ?",
            [req.params.id]
        );
        res.json({ message: "Benefit deleted successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =====================================
// WHS MONITORING AND MAINTENANCE
// =====================================

// Get maintenance records
app.get("/api/maintenance", async (req, res) => {
    try {
        const [rows] = await connection.execute(
            "SELECT * FROM maintenance"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add inspection / maintenance record
app.post("/api/maintenance", async (req, res) => {
    try {
        const { id, whsId, date, status, remarks } = req.body;

        await connection.beginTransaction();

        await connection.execute(
            `INSERT INTO maintenance
             (id, whs_id, date, status, remarks)
             VALUES (?, ?, ?, ?, ?)`,
            [id, whsId, date, status, remarks || null]
        );

        await connection.execute(
            "UPDATE whs SET status = ? WHERE id = ?",
            [status, whsId]
        );

        await connection.commit();

        res.status(201).json({
            message: "Inspection record saved successfully!"
        });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    }
});

// Delete maintenance record
app.delete("/api/maintenance/:id", async (req, res) => {
    try {
        await connection.execute(
            "DELETE FROM maintenance WHERE id = ?",
            [req.params.id]
        );
        res.json({ message: "Maintenance record deleted successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});