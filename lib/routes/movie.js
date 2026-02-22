'use strict';

const Joi = require('joi');

module.exports = [
    {
        method: 'post',
        path: '/movie',
        options: {
            auth: { scope: ['admin'] },
            tags: ['api'],
            validate: {
                payload: Joi.object({
                    title: Joi.string().required().min(1).example('Inception'),
                    description: Joi.string().required().example('Description...'),
                    releaseDate: Joi.date().required().example('2010-07-16'),
                    director: Joi.string().required().example('Christopher Nolan')
                })
            }
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            return await movieService.create(request.payload);
        }
    },
    {
        method: 'patch',
        path: '/movie/{id}',
        options: {
            auth: { scope: ['admin'] },
            tags: ['api'],
            validate: {
                params: Joi.object({ id: Joi.number().integer().required() }),
                payload: Joi.object({
                    title: Joi.string().min(1),
                    description: Joi.string(),
                    releaseDate: Joi.date(),
                    director: Joi.string()
                })
            }
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            return await movieService.update(request.params.id, request.payload);
        }
    },
    {
        method: 'delete',
        path: '/movie/{id}',
        options: {
            auth: { scope: ['admin'] },
            tags: ['api'],
            validate: {
                params: Joi.object({ id: Joi.number().integer().required() })
            }
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            await movieService.delete(request.params.id);
            return '';
        }
    },
    {
        method: 'get',
        path: '/movies',
        options: {
            auth: { scope: ['user', 'admin'] },
            tags: ['api']
        },
        handler: async (request, h) => {
            const { movieService } = request.services();
            return await movieService.findAll();
        }
    }
];
