import mongoose from 'mongoose';

const { Schema } = mongoose;

// ─── URL Validator ─────────────────────────────────────────────────────────────
const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

const urlValidator = {
  validator: isValidUrl,
  message: (props) => `"${props.value}" is not a valid URL`,
};

// ─── Article Schema ────────────────────────────────────────────────────────────
const ArticleSchema = new Schema(
  {
    // ── Core Fields ──────────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
      maxlength: [500, 'Title cannot exceed 500 characters'],
    },

    coverImage: {
      type: String,
      validate: {
        validator: (v) => !v || isValidUrl(v),
        message: (props) => `"${props.value}" is not a valid cover image URL`,
      },
      default: null,
    },

    publisherName: {
      type: String,
      required: [true, 'Publisher name is required'],
      trim: true,
      maxlength: [200, 'Publisher name cannot exceed 200 characters'],
    },

    publisherLogo: {
      type: String,
      validate: {
        validator: (v) => !v || isValidUrl(v),
        message: (props) => `"${props.value}" is not a valid publisher logo URL`,
      },
      default: null,
    },

    authorName: {
      type: String,
      trim: true,
      maxlength: [200, 'Author name cannot exceed 200 characters'],
      default: null,
    },

    datePosted: {
      type: Date,
      required: [true, 'Date posted is required'],
      default: Date.now,
    },

    // ── AI-Processed Content ─────────────────────────────────────────────────
    quickSummary: {
      type: String,
      trim: true,
      maxlength: [500, 'Quick summary cannot exceed 500 characters'],
      default: null,
    },

    detailedSummary: {
      type: String,
      trim: true,
      maxlength: [5000, 'Detailed summary cannot exceed 5000 characters'],
      default: null,
    },

    whyItMatters: {
      type: String,
      trim: true,
      maxlength: [2000, 'Why it matters cannot exceed 2000 characters'],
      default: null,
    },

    // ── Metadata ─────────────────────────────────────────────────────────────
    sourceUrl: {
      type: String,
      required: [true, 'Source URL is required'],
      unique: true,
      validate: urlValidator,
      trim: true,
    },

    originalContent: {
      type: String,
      default: null,
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['AI', 'Technology', 'Startups', 'Funding', 'Machine Learning'],
        message: '{VALUE} is not a valid category. Must be one of: AI, Technology, Startups, Funding, Machine Learning',
      },
    },
  },
  {
    timestamps: true,            // adds createdAt + updatedAt automatically
    collection: 'articles',
    versionKey: false,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// Compound: category + date (most common query pattern)
ArticleSchema.index({ category: 1, datePosted: -1 }, { name: 'idx_category_date' });

// Unique index on sourceUrl (prevents duplicate articles)
ArticleSchema.index({ sourceUrl: 1 }, { unique: true, name: 'idx_sourceUrl_unique' });

// Performance: full-text search on title
ArticleSchema.index({ title: 'text', quickSummary: 'text' }, { name: 'idx_text_search' });

// Performance: latest articles feed
ArticleSchema.index({ createdAt: -1 }, { name: 'idx_createdAt_desc' });

// Performance: publisher-based queries
ArticleSchema.index({ publisherName: 1, datePosted: -1 }, { name: 'idx_publisher_date' });

// ─── Virtuals ─────────────────────────────────────────────────────────────────
ArticleSchema.virtual('hasAiContent').get(function () {
  return !!(this.quickSummary || this.detailedSummary || this.whyItMatters);
});

ArticleSchema.set('toJSON', { virtuals: true });
ArticleSchema.set('toObject', { virtuals: true });

const Article = mongoose.model('Article', ArticleSchema);

export default Article;
