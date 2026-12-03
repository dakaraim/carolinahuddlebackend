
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

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ========================================
// IMAGE UPLOAD CONFIGURATION
// ========================================

const uploadFolder = path.join(__dirname, "public", "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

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
// MONGODB PLAYER SCHEMA
// ========================================

const playerMongoSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    number: {
        type: Number,
        required: true,
        min: 0,
        max: 99
    },

    position: {
        type: String,
        required: true,
        trim: true
    },

    years: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true,
        trim: true
    },

    img_name: {
        type: String,
        required: true,
        trim: true
    }

}, {
    timestamps: true
});

// Create Player model
const Player = mongoose.model("Player", playerMongoSchema);

// ========================================
// MONGODB COUNTER MODEL
// ========================================

const counterSchema = new mongoose.Schema({
    _id: String,

    seq: {
        type: Number,
        default: 0
    }
});

const Counter = mongoose.model("Counter", counterSchema);

// ========================================
// INITIAL HALL OF FAME PLAYERS
// ========================================

const initialPlayers = [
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
// IMAGE CLEANUP FUNCTION
// ========================================

const deleteUploadedImage = async (imageName) => {
    if (!imageName || !imageName.startsWith("uploads/")) {
        return;
    }

    const filename = path.basename(imageName);
    const imagePath = path.join(uploadFolder, filename);

    try {
        await fs.promises.unlink(imagePath);
    } catch (err) {
        if (err.code !== "ENOENT") {
            throw err;
        }
    }
};

// ========================================
// AUTOMATIC PLAYER ID
// ========================================

const getNextPlayerId = async () => {
    const counter = await Counter.findOneAndUpdate(
        { _id: "players" },
        { $inc: { seq: 1 } },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true
        }
    );

    return counter.seq;
};

// ========================================
// API HOMEPAGE
// ========================================

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ========================================
// GET ALL PLAYERS FROM MONGODB
// ========================================

app.get("/api/players", async (req, res) => {
    try {
        const players = await Player.find().sort({ id: 1 });

        res.json(players);

    } catch (err) {
        console.error("GET players error:", err);

        res.status(500).json({
            success: false,
            message: "Could not retrieve players."
        });
    }
});

// ========================================
// POST - ADD A HALL OF FAME PLAYER
// ========================================

app.post("/api/players", upload.single("image"), async (req, res) => {
    let imageName;

    try {
        imageName = req.file
            ? "uploads/" + req.file.filename
            : req.body.img_name;

        // Validate submitted information
        const value = await playerSchema.validateAsync({
            ...req.body,
            img_name: imageName
        });

        // Generate automatic numeric ID
        const newId = await getNextPlayerId();

        // Save new player to MongoDB
        const newPlayer = await Player.create({
            id: newId,
            ...value
        });

        res.status(201).json({
            success: true,
            message: "Player added successfully!",
            player: newPlayer
        });

    } catch (err) {
        if (req.file && imageName) {
            await deleteUploadedImage(imageName).catch(console.error);
        }

        if (err.isJoi) {
            return res.status(400).json({
                success: false,
                message: err.details[0].message
            });
        }

        console.error("POST player error:", err);

        res.status(500).json({
            success: false,
            message: "Could not add player."
        });
    }
});

// ========================================
// GET ONE PLAYER BY ID
// ========================================

app.get("/api/players/:id", async (req, res) => {
    try {
        const playerId = Number(req.params.id);

        if (!Number.isInteger(playerId) || playerId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid player ID."
            });
        }

        const player = await Player.findOne({ id: playerId });

        if (!player) {
            return res.status(404).json({
                success: false,
                message: "Player not found."
            });
        }

        res.json(player);

    } catch (err) {
        console.error("GET single player error:", err);

        res.status(500).json({
            success: false,
            message: "Could not retrieve player."
        });
    }
});

// ========================================
// PUT - UPDATE A HALL OF FAME PLAYER
// ========================================

app.put("/api/players/:id", upload.single("image"), async (req, res) => {
    let imageName;

    try {
        const playerId = Number(req.params.id);

        if (!Number.isInteger(playerId) || playerId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid player ID."
            });
        }

        // Find existing player in MongoDB
        const player = await Player.findOne({ id: playerId });

        if (!player) {
            return res.status(404).json({
                success: false,
                message: "Player not found."
            });
        }

        // Remember original image
        const oldImageName = player.img_name;

        // Use uploaded image or keep existing image
        imageName = req.file
            ? "uploads/" + req.file.filename
            : (req.body.img_name || oldImageName);

        // Validate updated information
        const value = await playerSchema.validateAsync({
            ...req.body,
            img_name: imageName
        });

        // Update player document
        Object.assign(player, value);

        await player.save();

        // Delete previous uploaded image after successful update
        if (req.file && oldImageName !== imageName) {
            await deleteUploadedImage(oldImageName).catch(console.error);
        }

        res.status(200).json({
            success: true,
            message: "Player updated successfully!",
            player: player
        });

    } catch (err) {
        // Clean up new image if update fails
        if (req.file && imageName) {
            await deleteUploadedImage(imageName).catch(console.error);
        }

        if (err.isJoi) {
            return res.status(400).json({
                success: false,
                message: err.details[0].message
            });
        }

        console.error("PUT player error:", err);

        res.status(500).json({
            success: false,
            message: "Could not update player."
        });
    }
});

// ========================================
// DELETE - REMOVE A HALL OF FAME PLAYER
// ========================================

app.delete("/api/players/:id", async (req, res) => {
    try {
        const playerId = Number(req.params.id);

        if (!Number.isInteger(playerId) || playerId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid player ID."
            });
        }

        // Delete player from MongoDB
        const deletedPlayer = await Player.findOneAndDelete({
            id: playerId
        });

        if (!deletedPlayer) {
            return res.status(404).json({
                success: false,
                message: "Player not found."
            });
        }

        // Remove associated uploaded image
        await deleteUploadedImage(deletedPlayer.img_name);

        res.status(200).json({
            success: true,
            message: "Player deleted successfully!",
            player: deletedPlayer
        });

    } catch (err) {
        console.error("DELETE player error:", err);

        res.status(500).json({
            success: false,
            message: "Could not delete player."
        });
    }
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
// INITIALIZE MONGODB DATA
// ========================================

const initializeDatabase = async () => {
    // Check whether players already exist
    const playerCount = await Player.countDocuments();

    // Add original players only if collection is empty
    if (playerCount === 0) {
        await Player.insertMany(initialPlayers);

        console.log("Initial Hall of Fame players added to MongoDB.");
    }

    // Find highest existing player ID
    const highestPlayer = await Player.findOne()
        .sort({ id: -1 })
        .select("id");

    const highestId = highestPlayer ? highestPlayer.id : 0;

    // Initialize or update numeric ID counter
    const existingCounter = await Counter.findById("players");

    if (!existingCounter) {
        await Counter.create({
            _id: "players",
            seq: highestId
        });
    } else if (existingCounter.seq < highestId) {
        existingCounter.seq = highestId;
        await existingCounter.save();
    }
};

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
    .then(async () => {
        console.log("Connected to MongoDB Atlas");

        await initializeDatabase();

        console.log("MongoDB database initialized.");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch(err => {
        console.error("Could not connect to MongoDB:", err);
        process.exit(1);
    });
