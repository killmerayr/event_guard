const nodemailer = require('nodemailer');

const transporter = process.env.MAIL_MODE === 'console'
  ? nodemailer.createTransport({ jsonTransport: true })
  : nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.mail.ru',
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });

/**
 * Отправка 6-значного кода подтверждения через SMTP Mail.ru
 * @param {string} toEmail - Почта пользователя
 * @param {string} code - Сгенерированный код подтверждения
 */
const sendVerificationEmail = async (toEmail, code) => {
  try {
    await transporter.sendMail({
      from: `"EventGuard Security" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: 'Код подтверждения регистрации',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 450px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: #222; text-align: center;">Подтверждение аккаунта</h2>
          <p style="color: #444; font-size: 15px; line-height: 1.4;">
            Для завершения авторизации/регистрации сотрудника в системе контроля безопасности EventGuard, введите следующий одноразовый код:
          </p>
          <div style="background-color: #f8f9fa; border-radius: 6px; padding: 15px; text-align: center; margin: 20px 0;">
            <span style="font-size: 30px; font-weight: bold; letter-spacing: 5px; color: #007bff;">${code}</span>
          </div>
          <p style="color: #888; font-size: 12px; text-align: center;">
            Код действителен в течение 10 минут. Если вы не запрашивали этот код, просто проигнорируйте письмо.
          </p>
        </div>
      `,
    });
    
    if (process.env.MAIL_MODE === 'console') {
      console.log(`[DEV-MAIL] Verification code for ${toEmail}: ${code}`);
    } else {
      console.log(`[SMTP-MAIL] Письмо успешно отправлено на ${toEmail}`);
    }
    return true;
  } catch (error) {
    console.error(`Ошибка при отправке почты через SMTP: ${error.message}`);
    const mailError = new Error('Не удалось отправить email с кодом подтверждения');
    mailError.status = 503;
    mailError.code = error.code;
    throw mailError;
  }
};

module.exports = { sendVerificationEmail };