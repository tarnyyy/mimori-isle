import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    usernameLower: { type: String, required: true, unique: true }, // for case-insensitive checks
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },                // never sent to clients
    avatar: { type: mongoose.Schema.Types.Mixed, default: null },  // null until they make one
    shells: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);

// The only shape of a user that ever leaves the server
export const publicUser = (u) => ({
  id: u._id.toString(),
  username: u.username,
  avatar: u.avatar,
  shells: u.shells,
});