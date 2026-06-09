const nodemailer = require('nodemailer');

// Настройка SMTP-транспорта для Mail.ru
const transporter = nodemailer.createTransport({
  host: 'smtp.mail.ru',
  port: 465,
  secure: true, // true для порта 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    // Предотвращает проблемы с самоподписанными сертификатами в некоторых окружениях
    rejectUnauthorized: false
  }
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
      htmlContent: `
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
    
    console.log(`[SMTP-MAIL] Письмо успешно отправлено на ${toEmail}`);
    return true;
  } catch (error) {
    console.error(`Ошибка при отправке почты через SMTP: ${error.message}`);
    throw new Error('Не удалось отправить email с кодом подтверждения');
  }
};

module.exports = { sendVerificationEmail };