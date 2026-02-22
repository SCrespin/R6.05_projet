'use strict';

module.exports = {
    plugin: {
        name: 'swagger',
        register: async (server) => {

            await server.register([
                require('@hapi/inert'),
                require('@hapi/vision'),
                {
                    plugin: require('hapi-swagger'),
                    options: {
                        info: {
                            title: 'API Documentation',
                            version: require('../../package.json').version
                        },
                        securityDefinitions: {
                            'jwt': {
                                'type': 'apiKey',
                                'name': 'Authorization',
                                'in': 'header'
                            }
                        },
                        security: [{ 'jwt': [] }]
                    }
                }
            ]);
        }
    }
};
