'use strict';

require('dotenv').config();

const fs = require('fs');
const resolv = fs.readFileSync('/etc/resolv.conf', 'utf8');
const match = resolv.match(/nameserver ([\d\.]+)/);
const dbHost = process.env.DB_HOST || (match ? match[1] : '127.0.0.1');

module.exports = {
    development: {
        client: 'mysql',
        connection: {
            host: dbHost,
            port: process.env.DB_PORT || 3307,
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'hapi',
            database: process.env.DB_DATABASE || 'user'
        },
        migrations: {
            directory: './lib/migrations'
        }
    }
};
