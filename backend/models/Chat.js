import mongoose from 'mongoose';

const { Schema } = mongoose;

// ─── Message Sub-Schema ────────────────────────────────────────────────────────
const MessageSchema = new Schema(
  {
    id: {
      type: String,
      required: [true, 'Message id is required'],
    },

    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [10000, 'Message text cannot exceed 10000 characters'],
    },

    isUser: {
      type: Boolean,
      required: [true, 'isUser flag is required'],
    },

    timestamp: {
      type: Date,
      required: [true, 'Message timestamp is required'],
      default: Date.now,
    },
  },
  { _id: false }   // don't auto-generate _id for each message; we manage our own id
);

// ─── Chat Schema ───────────────────────────────────────────────────────────────
const ChatSchema = new Schema(
  {
    // ── Session Management ───────────────────────────────────────────────────
    sessionId: {
      type: String,
      required: [true, 'Session ID is required'],
      trim: true,
      index: true,
    },

    // ── Article Link ─────────────────────────────────────────────────────────
    articleId: {
      type: Schema.Types.ObjectId,
      ref: 'Article',
      default: null,
      index: true,
    },

    articleTitle: {
      type: String,
      trim: true,
      maxlength: [500, 'Article title cannot exceed 500 characters'],
      default: null,
    },

    // ── Conversation History ─────────────────────────────────────────────────
    messages: {
      type: [MessageSchema],
      default: [],
      validate: {
        validator: (msgs) => msgs.length <= 500,
        message: 'A chat session cannot exceed 500 messages',
      },
    },
  },
  {
    timestamps: true,      // adds createdAt + updatedAt
    collection: 'chats',
    versionKey: false,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// Primary lookup: sessionId + createdAt (fetch session history sorted by time)
ChatSchema.index({ sessionId: 1, createdAt: -1 }, { name: 'idx_session_createdAt' });

// Article-based lookup: all chats for a given article, newest first
ChatSchema.index({ articleId: 1, createdAt: -1 }, { name: 'idx_article_createdAt' });

// Performance: clean-up / TTL queries — latest activity per session
ChatSchema.index({ updatedAt: -1 }, { name: 'idx_updatedAt_desc' });

// ─── Instance Methods ──────────────────────────────────────────────────────────
ChatSchema.methods.addMessage = function ({ id, text, isUser }) {
  this.messages.push({ id, text, isUser, timestamp: new Date() });
  return this.save();
};

ChatSchema.methods.getHistory = function () {
  return this.messages.sort((a, b) => a.timestamp - b.timestamp);
};

// ─── Static Methods ────────────────────────────────────────────────────────────
ChatSchema.statics.findOrCreateSession = async function (sessionId, articleId = null, articleTitle = null) {
  let chat = await this.findOne({ sessionId }).sort({ createdAt: -1 });
  if (!chat) {
    chat = await this.create({ sessionId, articleId, articleTitle, messages: [] });
  }
  return chat;
};

ChatSchema.statics.getSessionHistory = async function (sessionId) {
  return this.find({ sessionId }).sort({ createdAt: 1 }).lean();
};

const Chat = mongoose.model('Chat', ChatSchema);

export default Chat;
