'use strict';

const { Service } = require('@hapipal/schmervice');
const Amqp = require('amqplib');
const Stringify = require('csv-stringify/sync');

module.exports = class ExportService extends Service {

    constructor(...args) {

        super(...args);
        // Start consumer
        this.startConsumer().catch((err) => {
            console.error('Failed to start RabbitMQ consumer:', err);
        });
    }

    async requestExport(email) {

        const connection = await Amqp.connect('amqp://localhost');
        const channel = await connection.createChannel();
        const queue = 'export_movies';

        await channel.assertQueue(queue, { durable: true });
        channel.sendToQueue(queue, Buffer.from(JSON.stringify({ email })));

        setTimeout(() => {
            connection.close();
        }, 500);
    }

    async startConsumer() {

        const connection = await Amqp.connect('amqp://localhost');
        const channel = await connection.createChannel();
        const queue = 'export_movies';

        await channel.assertQueue(queue, { durable: true });

        console.log('Waiting for messages in %s.', queue);

        channel.consume(queue, async (msg) => {

            if (msg !== null) {
                const { email } = JSON.parse(msg.content.toString());
                console.log('Received export request for %s', email);

                try {
                    await this.processExport(email);
                    channel.ack(msg);
                } catch (err) {
                    console.error('Error processing export:', err);
                    // channel.nack(msg); // Optional: requeue or DLQ
                }
            }
        });
    }

    async processExport(email) {

        const { Movie } = this.server.models();
        const { mailService } = this.server.services();

        const movies = await Movie.query();

        // Convert to plain objects to avoid internal Objection/Knex properties
        const moviesPlain = movies.map(m => ({
            id: m.id,
            title: m.title,
            description: m.description,
            director: m.director,
            releaseDate: m.releaseDate,
            createdAt: m.createdAt,
            updatedAt: m.updatedAt
        }));

        const csv = Stringify.stringify(moviesPlain, { header: true });

        if (mailService) {
            await mailService.sendExport(email, csv);
        }
    }
};
