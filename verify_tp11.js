'use strict';

const Glue = require('@hapi/glue');
const Manifest = require('./server/manifest'); // Adjust path as needed
const Assert = require('assert');

const { deployment } = require('./server');

(async () => {

    let server;

    try {
        server = await deployment({ start: false });

        console.log('Server initialized.');

        // 1. Create User
        console.log('1. Creating User...');
        const createUserRes = await server.inject({
            method: 'POST',
            url: '/user',
            payload: {
                firstName: 'Test',
                lastName: 'User',
                username: 'testbase',
                mail: 'testbase@example.com',
                password: 'password123'
            }
        });

        if (createUserRes.statusCode !== 200) {
            console.error('Create User Failed:', createUserRes.result);
        }
        Assert.strictEqual(createUserRes.statusCode, 200, 'User creation failed');
        const user = createUserRes.result;
        console.log('User created:', user.id);

        // 2. Login User
        console.log('2. Logging in User...');
        const loginRes = await server.inject({
            method: 'POST',
            url: '/user/login',
            payload: {
                mail: 'testbase@example.com',
                password: 'password123'
            }
        });

        Assert.strictEqual(loginRes.statusCode, 200, 'Login failed');
        const token = loginRes.result.token;
        Assert.ok(token, 'Token not returned');
        console.log('Token received.');

        // 3. GET /users (Protected - scope: user)
        console.log('3. Testing GET /users (User Scope)...');
        const getRes = await server.inject({
            method: 'GET',
            url: '/users',
            headers: { Authorization: token }
        });
        Assert.strictEqual(getRes.statusCode, 200, 'GET /users failed with valid token');
        console.log('GET /users Success.');

        // 4. DELETE /user/{id} (Protected - scope: admin) - Should Fail
        console.log('4. Testing DELETE /user/{id} (Admin Scope) with User Token...');
        const deleteFailRes = await server.inject({
            method: 'DELETE',
            url: `/user/${user.id}`,
            headers: { Authorization: token }
        });
        Assert.strictEqual(deleteFailRes.statusCode, 403, 'DELETE should be forbidden for user scope');
        console.log('DELETE correctly forbidden.');

        // 5. Elevate rights (Update DB directly)
        console.log('5. Elevating user to Admin...');
        const { User } = server.models();
        await User.query().patch({ scope: ['admin'] }).findById(user.id);

        // 6. Login Admin (to get new token with admin scope)
        console.log('6. Logging in as Admin...');
        const loginAdminRes = await server.inject({
            method: 'POST',
            url: '/user/login',
            payload: {
                mail: 'testbase@example.com',
                password: 'password123'
            }
        });
        const adminToken = loginAdminRes.result.token;
        console.log('Admin Token received.');

        // 7. DELETE /user/{id} (Protected - scope: admin) - Should Succeed
        console.log('7. Testing DELETE /user/{id} with Admin Token...');
        const deleteSuccessRes = await server.inject({
            method: 'DELETE',
            url: `/user/${user.id}`,
            headers: { Authorization: adminToken }
        });
        Assert.strictEqual(deleteSuccessRes.statusCode, 200, 'DELETE failed with admin token');
        console.log('DELETE Success.');

        console.log('✅ ALL TESTS PASSED');

    } catch (err) {
        console.error('❌ TEST FAILED:', err);
        process.exit(1);
    } finally {
        if (server) {
            await server.stop();
        }
        process.exit(0);
    }
})();
