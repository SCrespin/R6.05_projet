'use strict';

const { Service } = require('@hapipal/schmervice');
const Nodemailer = require('nodemailer');

module.exports = class MailService extends Service {

    constructor(...args) {

        super(...args);

        // Create a transporter using Ethereal config from env or default
        this.transporter = Nodemailer.createTransport({
            host: process.env.MAIL_HOST || 'smtp.ethereal.email',
            port: process.env.MAIL_PORT || 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.MAIL_USER || 'ethereal_user',
                pass: process.env.MAIL_PASS || 'ethereal_pass'
            }
        });
    }

    async sendWelcome(user) {

        const info = await this.transporter.sendMail({
            from: '"IUT Movie Project" <no-reply@iut.fr>',
            to: user.mail,
            subject: 'Welcome to IUT Movie Project!',
            text: `Hello ${user.firstName},\n\nWelcome to our movie platform. We are glad to have you with us!\n\nBest regards,\nThe Team`,
            html: `<p>Hello <b>${user.firstName}</b>,</p><p>Welcome to our movie platform. We are glad to have you with us!</p><p>Best regards,<br>The Team</p>`
        });

        console.log('Message sent: %s', info.messageId);
        console.log('Preview URL: %s', Nodemailer.getTestMessageUrl(info));
    }

    async sendNewMovie(user, movie) {

        const info = await this.transporter.sendMail({
            from: '"IUT Movie Project" <no-reply@iut.fr>',
            to: user.mail,
            subject: `New Movie Released: ${movie.title}`,
            text: `Hello ${user.firstName},\n\nA new movie "${movie.title}" directed by ${movie.director} has been added to our collection.\n\nDescription: ${movie.description}\n\nCheck it out!`,
            html: `<p>Hello <b>${user.firstName}</b>,</p><p>A new movie "<b>${movie.title}</b>" directed by ${movie.director} has been added to our collection.</p><p><i>${movie.description}</i></p><p>Check it out!</p>`
        });

        console.log('New Movie Email sent to %s', user.mail);
    }

    async sendMovieUpdated(user, movie) {

        const info = await this.transporter.sendMail({
            from: '"IUT Movie Project" <no-reply@iut.fr>',
            to: user.mail,
            subject: `Movie Updated: ${movie.title}`,
            text: `Hello ${user.firstName},\n\nThe movie "${movie.title}" in your favorites has been updated.\n\nCheck out the changes!`,
            html: `<p>Hello <b>${user.firstName}</b>,</p><p>The movie "<b>${movie.title}</b>" in your favorites has been updated.</p><p>Check out the changes!</p>`
        });

        console.log('Movie Update Email sent to %s', user.mail);
    }

    async sendExport(email, csvContent) {

        const info = await this.transporter.sendMail({
            from: '"IUT Movie Project" <no-reply@iut.fr>',
            to: email,
            subject: 'Movies Export',
            text: 'Here is the export of the movies library.',
            attachments: [
                {
                    filename: 'movies.csv',
                    content: csvContent
                }
            ]
        });

        console.log('Export Email sent to %s', email);
    }
};
