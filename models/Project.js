const mongoose = require('mongoose');

// --- Nested Schema for Keyframe State ---
const KeyframeStateSchema = new mongoose.Schema({
    time: { type: Number, required: true },
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    rotation: { type: Number, default: 0 },
    scale: { type: Number, default: 1 },
    limbPositions: {
        headRotation: { type: Number, default: 0 },
        rightArmRotation: { type: Number, default: 0 },
    }
}, { _id: false });

// --- Nested Schema for Animated Assets (Characters & Props) ---
const AnimatedAssetSchema = new mongoose.Schema({
    assetId: { type: String, required: true },
    assetType: { type: String, enum: ['character', 'prop', 'text'], required: true },
    assetName: { type: String, required: true },
    assetPath: { type: String, required: true },
    keyframes: [KeyframeStateSchema],
}, { _id: false });


// --- Main Project Schema ---
const ProjectSchema = new mongoose.Schema({
    projectName: { type: String, required: true, trim: true },
    userId: { type: String, default: 'local_dev_user' }, 
    createdAt: { type: Date, default: Date.now },
    lastModified: { type: Date, default: Date.now },
    duration: { type: Number, default: 5 },
    
    scene: {
        backgroundPath: { type: String, default: '/assets/backgrounds/1.jpg' },
        musicPath: { type: String, default: '' },
    },

    timelineElements: [AnimatedAssetSchema]
});

module.exports = mongoose.model('Project', ProjectSchema);