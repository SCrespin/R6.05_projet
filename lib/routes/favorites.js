'use strict';

const Joi = require('joi');

module.exports = [
    {
        method: 'post',
        path: '/movie/{id}/favorite',
        options: {
            auth: { scope: ['user', 'admin'] },
            tags: ['api'],
            validate: {
                params: Joi.object({ id: Joi.number().integer().required() })
            }
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            // Assuming JWT credentials contain user id in payload or id can be fetched
            // The jwt strategy credentials return artifacts.decoded.payload.
            // But payload usually is { aud, iss, ... scope }. It MIGHT NOT have database ID unless I put it there.
            // Checking UserService.login... I put firstName, lastName, email, scope. I DID NOT PUT ID.
            // I need to update UserService.login to include ID in token or fetch user by email.
            // Better to include ID in token.

            // For now, I'll assume request.auth.credentials has email, and I'll fetch user.
            // Or I should fix UserService.login immediately.

            // Temporary fix fetch user by email from token
            const { User } = request.models();
            const user = await User.query().findOne({ mail: request.auth.credentials.email });

            await movieService.addFavorite(user.id, request.params.id);
            return '';
        }
    },
    {
        method: 'delete',
        path: '/movie/{id}/favorite',
        options: {
            auth: { scope: ['user', 'admin'] },
            tags: ['api'],
            validate: {
                params: Joi.object({ id: Joi.number().integer().required() })
            }
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            const { User } = request.models();
            const user = await User.query().findOne({ mail: request.auth.credentials.email });

            await movieService.removeFavorite(user.id, request.params.id);
            return '';
        }
    }
];
