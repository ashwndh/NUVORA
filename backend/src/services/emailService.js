import nodemailer from 'nodemailer';

export const sendOtpEmail = async (email, otp, type = 'Verification') => {
  // Transporter INSIDE function — env vars guaranteed loaded by now
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    }
  });

  const mailOptions = {
    from: `"NUVORA" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Your NUVORA ${type} OTP`,
    html: `
      <div style="background:#0B1713;padding:40px;font-family:sans-serif;color:#F5F0E8;">
        <h2 style="color:#FFE9B0;letter-spacing:4px;">NUVORA</h2>
        <h3>${type} Code</h3>
        <p>Your OTP is:</p>
        <div style="background:#172A21;padding:20px;border-radius:8px;text-align:center;">
          <span style="font-size:36px;font-weight:bold;color:#FFE9B0;letter-spacing:12px;">${otp}</span>
        </div>
        <p style="color:#B8B6AA;margin-top:20px;">Valid for 5 minutes. Do not share.</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
};