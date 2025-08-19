import nodemailer from 'nodemailer'

export default async function sendEmail(studentEmail, intDate, studentName) {
  const transporter = nodemailer.createTransport({
    service: 'gmail', // change this value if your email is'nt gmail
    auth: {
      user: "example@gmail.com",
      pass: "App Password",
    },
  });

  const mailOptions = {
    from: '"School_Name" <school_email>',
    to: studentEmail,
    subject: "موعد المقابلة-اسم المدرسة",
    html: `<!DOCTYPE html>
            <html lang="ar" dir="rtl">
            <head>
              <meta charset="UTF-8">
              <title>موعد المقابلة - اسم المدرسة</title>
              <style>
                * {
                direction: rtl;
                }
                body {
                  font-family: 'Tahoma', sans-serif;
                  background-color: #f9f9f9;
                  color: #333;
                  padding: 20px;
                  line-height: 1.8;
                }
                .container {
                  background-color: #fff;
                  border: 1px solid #ccc;
                  max-width: 600px;
                  margin: auto;
                  padding: 25px;
                  border-radius: 10px;
                  box-shadow: 0 0 10px rgba(0,0,0,0.05);
                }
                .header {
                  text-align: center;
                  margin-bottom: 25px;
                }
                .footer {
                  text-align: center;
                  margin-top: 30px;
                  font-size: 0.9em;
                  color: #555;
                }
                .location {
                  font-weight: bold;
                  color: #007bff;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h2>اسم المدرسة</h2>
                  <p>إشعار بموعد المقابلة الشخصية</p>
                </div>

                <p>إلى الطالب الكريم:</p>
                <p><strong>${studentName}</strong></p>

                <p>نود إعلامك بأنه قد تم تحديد موعد المقابلة الشخصية الخاصة بك وذلك في:</p>

                <ul>
                  <li><strong>تاريخ المقابلة:</strong> ${intDate}</li>
                  <li><strong>المكان:</strong> <span class="location">المقر الرئيسي لمدارس ... </span></li>
                </ul>

                <p>يرجى الحضور قبل الموعد بعشر دقائق مصطحباً كافة المستمسكات المطلوبة.</p>

                <p>نتمنى لك التوفيق والنجاح.</p>

                <div class="footer">
                  مع تحيات<br>
                  إدارة مدارس (اسم المدرسة)
                </div>
              </div>
            </body>
            </html>
            `
  };

  return transporter.sendMail(mailOptions);
}
