import { transporter } from "./email.service.js";

const signupVerificationMail = async (toEmail: string, verifyUrl: string) => {
  await transporter.sendMail({
    to: toEmail,
    subject: "Verify your email",
    html: `
    <p>Please verify your email.</p>
    <a href="${verifyUrl}">
      Verify Email
    </a>
  `,
  });
};

export {signupVerificationMail}
