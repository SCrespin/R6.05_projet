'use strict';

const Lab = require('@hapi/lab');
const { expect } = require('@hapi/code');
const { deployment } = require('../server');

const { describe, it, before, after } = exports.lab = Lab.script();

describe('Final Project Tests', () => {

    let server;
    let adminToken;
    let userToken;
    let userId;
    let movieId;

    before(async () => {
        server = await deployment({ start: false });

        // Setup DB (assume running for now or use in-memory sqlite if configured, but we use mysql)
        // We will assume DB is up.
    });

    after(async () => {
        await server.stop();
    });

    it('should create an admin user and login', async () => {
        // Create Admin via direct DB access or specific flow?
        // Let's create a regular user then elevate rights
        const res = await server.inject({
            method: 'post',
            url: '/user',
            payload: {
                firstName: 'Admin',
                lastName: 'Test',
                username: 'admintest',
                mail: 'admin.test@example.com',
                password: 'password123'
            }
        });

        // If conflict (already exists), assume existing and login
        if (res.statusCode !== 409) {
            expect(res.statusCode).to.equal(200);
        }

        // Elevate
        const { User } = server.models();
        const user = await User.query().findOne({ mail: 'admin.test@example.com' });
        await User.query().patch({ scope: ['admin'] }).findById(user.id);

        const login = await server.inject({
            method: 'post',
            url: '/user/login',
            payload: { mail: 'admin.test@example.com', password: 'password123' }
        });

        expect(login.statusCode).to.equal(200);
        adminToken = login.result.token;
    });

    it('should create a regular user and login', async () => {
        const res = await server.inject({
            method: 'post',
            url: '/user',
            payload: {
                firstName: 'User',
                lastName: 'Test',
                username: 'usertest',
                mail: 'user.test@example.com',
                password: 'password123'
            }
        });

        if (res.statusCode !== 409) {
            expect(res.statusCode).to.equal(200);
            userId = res.result.id;
        } else {
            const { User } = server.models();
            const user = await User.query().findOne({ mail: 'user.test@example.com' });
            userId = user.id;
        }

        const login = await server.inject({
            method: 'post',
            url: '/user/login',
            payload: { mail: 'user.test@example.com', password: 'password123' }
        });

        expect(login.statusCode).to.equal(200);
        userToken = login.result.token;
    });

    it('should allow admin to create a movie', async () => {
        const res = await server.inject({
            method: 'post',
            url: '/movie',
            headers: { Authorization: adminToken },
            payload: {
                title: 'Test Movie',
                description: 'A test movie',
                releaseDate: '2023-01-01',
                director: 'Tester'
            }
        });

        expect(res.statusCode).to.equal(200);
        movieId = res.result.id;
    });

    it('should allow user to list movies', async () => {
        const res = await server.inject({
            method: 'get',
            url: '/movies',
            headers: { Authorization: userToken }
        });

        expect(res.statusCode).to.equal(200);
        expect(res.result).to.be.an.array();
        expect(res.result.length).to.be.at.least(1);
    });

    it('should allow user to add favorite', async () => {
        const res = await server.inject({
            method: 'post',
            url: `/movie/${movieId}/favorite`,
            headers: { Authorization: userToken }
        });

        expect(res.statusCode).to.equal(200);
    });

    it('should prevent user from adding duplicate favorite', async () => {
        const res = await server.inject({
            method: 'post',
            url: `/movie/${movieId}/favorite`,
            headers: { Authorization: userToken }
        });

        expect(res.statusCode).to.equal(409);
    });

    it('should allow user to remove favorite', async () => {
        const res = await server.inject({
            method: 'delete',
            url: `/movie/${movieId}/favorite`,
            headers: { Authorization: userToken }
        });

        expect(res.statusCode).to.equal(200);
    });

    it('should allow admin to request export (Status 202)', async () => {
        const res = await server.inject({
            method: 'get',
            url: `/export/movies`,
            headers: { Authorization: adminToken }
        });

        expect(res.statusCode).to.equal(202);
    });
});
