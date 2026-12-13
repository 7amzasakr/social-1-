import nodemailer from "nodemailer"


export const sendEmail = async ({to, subject, html}:{to:string,subject:string,html:string}) => {
    const transporter = nodemailer.createTransport({
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.PASS,
        },
        service: "gmail",
    })

    return transporter.sendMail({
        from: `Social App <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
    })
}

