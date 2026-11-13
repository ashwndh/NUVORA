import mongoose from 'mongoose';
const otpSchema = new mongoose.Schema({
  
  email: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['signup', 'forgot_password', 'email_change','current_email_verify'],
    default: 'signup',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300, //delete from the mongoDB after 5 minuts (TTL index)
  },

})

const OTP=mongoose.model('OTP',otpSchema);
export default OTP;