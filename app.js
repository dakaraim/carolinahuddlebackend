
require("dotenv").config();

const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const Joi = require("joi");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ========================================
// IMAGE UPLOAD CONFIGURATION
// ========================================

// Create uploads folder if it doesn't exist
const uploadFolder = path.join(__dirname, "public", "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

// Configure image storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" +
            Math.round(Math.random() * 1000000000);

        cb(
            null,
            uniqueName + path.extname(file.originalname).toLowerCase()
        );
    }
});

// Only allow image files
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new Error("Only image files are allowed."));
    }
};

// Configure Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// ========================================
// CAROLINA HUDDLE HALL OF FAME PLAYER DATA
// ========================================

const players = [
    {
        id: 1,
        name: "Steve Smith Sr.",
        number: 89,
        position: "Wide Receiver",
        years: "2001 - 2013",
        description: "A legendary Panthers receiver known for his toughness, speed, and memorable performances.",
        img_name: "images/stevesmith.png"
    },
    {
        id: 2,
        name: "Cam Newton",
        number: 1,
        position: "Quarterback",
        years: "2011 - 2019",
        description: "A dynamic quarterback who became one of the most recognizable players in Panthers history.",
        img_name: "images/camnewton.png"
    },
    {
        id: 3,
        name: "Luke Kuechly",
        number: 59,
        position: "Linebacker",
        years: "2012 - 2019",
        description: "A dominant linebacker known for his intelligence, tackling ability, and leadership on defense.",
        img_name: "images/lukekuechly.png"
    },
    {
        id: 4,
        name: "Julius Peppers",
        number: 90,
        position: "Defensive End",
        years: "2002 - 2009",
        description: "An elite defensive end who became one of the most accomplished defensive players in franchise history.",
        img_name: "images/juliuspeppers.png"
    },
    {
        id: 5,
        name: "Thomas Davis Sr.",
        number: 58,
        position: "Linebacker",
        years: "2005 - 2018",
        description: "A respected Panthers linebacker remembered for his leadership, toughness, and dedication to the team.",
        img_name: "images/thomasdavissr.png"
    },
    {
        id: 6,
        name: "DeAngelo Williams",
        number: 34,
        position: "Running Back",
        years: "2006 - 2014",
        description: "A productive running back who provided Carolina with speed and big-play ability out of the backfield.",
        img_name: "images/deangelowilliams.png"
    },
    {
        id: 7,
        name: "Jordan Gross",
        number: 69,
        position: "Offensive Tackle",
        years: "2003 - 2013",
        description: "A dependable offensive tackle who protected Panthers quarterbacks for more than a decade.",
        img_name: "images/jordangross.png"
    },
    {
        id: 8,
        name: "Greg Olsen",
        number: 88,
        position: "Tight End",
        years: "2011 - 2019",
        description: "A reliable tight end who became one of Carolina's most important receiving targets.",
        img_name: "images/gregolsen.png"
    }
];

// ========================================
// JOI VALIDATION
// ========================================

const playerSchema = Joi.object({
    name: Joi.string().trim().min(2).required(),
    number: Joi.number().integer().min(0).max(99).required(),
    position: Joi.string().trim().min(2).required(),
    years: Joi.string().trim().required(),
    description: Joi.string().trim().min(10).required(),
    img_name: Joi.string().trim().required()
});

// ========================================
// API HOMEPAGE
// ========================================

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ========================================
// GET ALL PLAYERS
// ========================================

app.get("/api/players", (req, res) => {
    res.json(players);
});

// ========================================
// POST - ADD A HALL OF FAME PLAYER
// ========================================

app.post("/api/players", upload.single("image"), (req, res) => {

    // Use uploaded image path or existing image path
    const imageName = req.file
        ? "uploads/" + req.file.filename
        : req.body.img_name;

    // Validate submitted player information
    const { error, value } = playerSchema.validate({
        ...req.body,
        img_name: imageName
    });

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message
        });
    }

    // Create the new player with an automatic ID
    const newPlayer = {
        id: players.length > 0
            ? Math.max(...players.map(player => player.id)) + 1
            : 1,
        ...value
    };

    // Add the player to the array
    players.push(newPlayer);

    // Return success response
    res.status(201).json({
        success: true,
        message: "Player added successfully!",
        player: newPlayer
    });
});

// ========================================
// GET ONE PLAYER BY ID
// ========================================

app.get("/api/players/:id", (req, res) => {
    const player = players.find(
        item => item.id === Number(req.params.id)
    );

    if (!player) {
        return res.status(404).json({
            success: false,
            message: "Player not found"
        });
    }

    res.json(player);
});

// ========================================
// PUT - UPDATE A HALL OF FAME PLAYER
// ========================================

app.put("/api/players/:id", upload.single("image"), (req, res) => {

    // Find the player using their ID
    const player = players.find(
        item => item.id === Number(req.params.id)
    );

    if (!player) {
        return res.status(404).json({
            success: false,
            message: "Player not found"
        });
    }

    // Keep the existing image unless a new one is uploaded
    const imageName = req.file
        ? "uploads/" + req.file.filename
        : (req.body.img_name || player.img_name);

    // Validate updated player information
    const { error, value } = playerSchema.validate({
        ...req.body,
        img_name: imageName
    });

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message
        });
    }

    // Update the player
    Object.assign(player, value);

    // Return success response
    res.status(200).json({
        success: true,
        message: "Player updated successfully!",
        player: player
    });
});

// ========================================
// DELETE - REMOVE A HALL OF FAME PLAYER
// ========================================

app.delete("/api/players/:id", (req, res) => {

    // Find the player's position in the array
    const playerIndex = players.findIndex(
        item => item.id === Number(req.params.id)
    );

    if (playerIndex === -1) {
        return res.status(404).json({
            success: false,
            message: "Player not found"
        });
    }

    // Remove the player from the array
    const deletedPlayer = players.splice(playerIndex, 1)[0];

    // Return success response
    res.status(200).json({
        success: true,
        message: "Player deleted successfully!",
        player: deletedPlayer
    });
});

// ========================================
// MULTER ERROR HANDLING
// ========================================

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message: err.code === "LIMIT_FILE_SIZE"
                ? "Image must be 5 MB or smaller."
                : err.message
        });
    }

    if (err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    next();
});

// ========================================
// CONNECT TO MONGODB AND START SERVER
// ========================================

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    console.error(
        "MONGODB_URI is missing. Check your .env file or Render Environment Variables."
    );
    process.exit(1);
}

mongoose
    .connect(MONGODB_URI)
    .then(() => {
        console.log("Connected to MongoDB Atlas");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch(err => {
        console.error("Could not connect to MongoDB:", err);
        process.exit(1);
    });

