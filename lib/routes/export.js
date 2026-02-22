'use strict';

module.exports = [
    {
        method: 'get',
        path: '/export/movies',
        options: {
            auth: { scope: ['admin'] },
            tags: ['api']
        },
        handler: async (request, h) => {

            const { exportService } = request.services();
            const adminEmail = request.auth.credentials.email;

            await exportService.requestExport(adminEmail);

            return h.response().code(202); // Accepted
        }
    }
];
