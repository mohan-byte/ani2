const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const UserSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

// FIX: Remove 'next' argument from the function signature and rely on promise resolution.
// This is the common fix for "TypeError: next is not a function" in async Mongoose hooks.
UserSchema.pre('save', async function() {
    if (!this.isModified('password')) {
        return; // Return instead of calling next()
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        // Do NOT call next() here; Mongoose handles success automatically.
    } catch (err) {
        // If an error occurs, Mongoose will catch the thrown exception (or rejected promise)
        // and propagate it, stopping the save operation.
        console.error("Error during password hashing (User hook):", err);
        throw err; // Ensure the error is thrown up to stop save
    }
});

UserSchema.methods.comparePassword = function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);