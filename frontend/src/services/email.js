import emailjs from "emailjs-com";

export const sendEmail = (name, email, message) => {
  const templateParams = {
    to_name: name,
    to_email: email,
    message: message,
  };

  return emailjs.send(
    "service_z0vzd0g",
    "template_qgyezri",
    templateParams,
    "FJ6NjkvgZm8IrpLbB"
  );
};