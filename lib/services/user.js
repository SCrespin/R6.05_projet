const { Service } = require('@hapipal/schmervice');
const Boom = require('@hapi/boom');
const Jwt = require('@hapi/jwt');
const Encrypt = require('@crespin/iut-encrypt');

module.exports = class UserService extends Service {

    async create(user) {

        const { User } = this.server.models();

        user.password = Encrypt.sha1(user.password);

        const userResult = await User.query().insertAndFetch(user);

        const { mailService } = this.server.services();

        // Fire and forget - don't block response
        if (mailService) {
            mailService.sendWelcome(userResult).catch(console.error);
        }

        return userResult;
    }

    findAll() {

        const { User } = this.server.models();

        return User.query();
    }

    delete(id) {

        const { User } = this.server.models();

        return User.query().deleteById(id);
    }

    update(id, user) {

        const { User } = this.server.models();

        if (user.password) {
            user.password = Encrypt.sha1(user.password);
        }

        return User.query().patchAndFetchById(id, user);
    }

    async login(mail, password) {

        const { User } = this.server.models();

        const user = await User.query().findOne({ mail });

        if (!user) {
            throw Boom.unauthorized();
        }

        if (Encrypt.sha1(password) !== user.password) {
            throw Boom.unauthorized();
        }

        const token = Jwt.token.generate(
            {
                aud: 'urn:audience:iut',
                iss: 'urn:issuer:iut',
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.mail,
                scope: user.scope
            },
            {
                key: 'random_string',
                algorithm: 'HS512'
            },
            {
                ttlSec: 14400 // 4 hours
            }
        );

        return { login: 'successful', token };
    }
};
