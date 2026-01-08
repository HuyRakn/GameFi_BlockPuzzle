const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    address: { type: String, required: true, unique: true },
    highScores: {
        classic: { type: Number, default: 0 },
        survival: { type: Number, default: 0 }
    },
    createdAt: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
