const mongoose = require('mongoose');

const PlayerSchema = new mongoose.Schema({
    address: { type: String, required: true },
    nickname: { type: String, default: null },
    score: { type: Number, default: 0 },
    eliminated: { type: Boolean, default: false },
    paid: { type: Boolean, default: false },
    round: { type: Number, default: 1 },
    hasBye: { type: Boolean, default: false },
    disconnected: { type: Boolean, default: false },
    cancelled: { type: Boolean, default: false },
    paymentSignature: { type: String, default: null } // Store signature to prevent reuse
});

const RoomSchema = new mongoose.Schema({
    roomId: { type: String, required: true, unique: true },
    config: {
        size: { type: Number, required: true },
        entryFee: { type: Number, required: true },
        prizePool: { type: Number, required: true },
        isCustom: { type: Boolean, default: false } // Flag for custom room
    },
    customId: { type: String, default: null }, // 6-digit distinct ID for custom rooms
    players: [PlayerSchema],
    currentRound: { type: Number, default: 1 },
    isFull: { type: Boolean, default: false },
    allPaid: { type: Boolean, default: false },
    started: { type: Boolean, default: false },
    finished: { type: Boolean, default: false },
    winner: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Update timestamp on save
RoomSchema.pre('save', function () {
    this.updatedAt = Date.now();
});

module.exports = mongoose.model('Room', RoomSchema);
