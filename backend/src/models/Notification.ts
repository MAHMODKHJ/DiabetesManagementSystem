import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'glucose_high'
  | 'glucose_low'
  | 'medication_reminder'
  | 'medication_missed'
  | 'report_ready'
  | 'system';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  severity: 'info' | 'warning' | 'critical';
  relatedId?: mongoose.Types.ObjectId;
  relatedModel?: string;
  scheduledFor?: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    type: {
      type: String,
      enum: ['glucose_high', 'glucose_low', 'medication_reminder', 'medication_missed', 'report_ready', 'system'],
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    isRead: { type: Boolean, default: false },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
    },
    relatedId: { type: Schema.Types.ObjectId },
    relatedModel: { type: String },
    scheduledFor: Date,
    sentAt: Date,
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export default mongoose.model<INotification>('Notification', notificationSchema);
