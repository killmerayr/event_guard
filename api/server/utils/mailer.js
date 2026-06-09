const nodemailer = require('nodemailer');

// Настройка SMTP-транспорта
const transporter = nodemailer.createTransport({
  host: 'smtp.mail.ru',
  port: 465,          // ПОЧИНИЛИ: 465 порт не блокируется Рендером
  secure: true,       // ПОЧИНИЛИ: строго true для порта 465 (SSL)
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false // Защита от строгих проверок сертификатов в облаке
  }
});

/**
/**
 * Отправка 6-значного кода подтверждения через API Unisender Go
 * @param {string} toEmail - Почта пользователя
 * @param {string} code - Сгенерированный код
 */
const sendVerificationEmail = async (toEmail, code) => {
  try {
    const response = await fetch('https://go1.unisender.ru/ru/transactional/api/v1/email/send.json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': process.env.UNISENDER_API_KEY
      },
      body: JSON.stringify({
        message: {
          // Берем технический email, который выдал Unisender
          sender_email: process.env.UNISENDER_SENDER_EMAIL,
          sender_name: "EventGuard Security",
          recipients: [
            { email: toEmail }
          ],
          subject: "Код подтверждения регистрации",
          body: {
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
            `
          }
        }
      })
    });

    const result = await response.json();

    // Unisender в случае успеха возвращает статус 200 и объект со статусом "success"
    if (result.status === 'error') {
      throw new Error(result.message || 'Ошибка Unisender API');
    }

    console.log(`[Unisender Go] Код успешно отправлен на ${toEmail}. ID сообщения: ${result.job_id}`);
    return true;

  } catch (error) {
    console.error(`Ошибка при отправке почты через Unisender: ${error.message}`);
    // Кидаем ту же самую ошибку, которую ждут твои контроллеры логина и регистрации
    throw new Error('Не удалось отправить email с кодом подтверждения');
  }
};

module.exports = { sendVerificationEmail };

module.exports = { sendVerificationEmail };